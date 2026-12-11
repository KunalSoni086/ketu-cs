const path = require('path');
const mongoose = require('mongoose');
const multer = require('multer');
const Expense = require('../models/Expense');
const { PAYMENT_METHODS } = require('../models/Expense');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange, dayRange } = require('../utils/dates');
const { round2 } = require('../utils/stats');

const MAX_FILE_BYTES = 3 * 1024 * 1024; // Vercel rejects request bodies over 4.5 MB, so keep files below that
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toNumber = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);
const text = (v) => (typeof v === 'string' ? v.trim() : '');

/* ---------- receipt upload (kept in memory, saved inside MongoDB) ---------- */

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_FILE_BYTES, files: 1 } }).single('receipt');

const handleUpload = (req, res, next) =>
  upload(req, res, (err) => {
    if (!err) return next();
    if (err.code === 'LIMIT_FILE_SIZE') return next(httpError(400, 'Receipt must be 3 MB or smaller'));
    return next(httpError(400, 'Could not read the uploaded file'));
  });

// Decide the real file type from the first bytes, not from the name the browser sent.
function sniffType(buf) {
  if (buf.length < 12) return null;
  const head4 = buf.subarray(0, 4).toString('latin1');
  if (head4 === '%PDF') return 'application/pdf';
  if (buf[0] === 0x89 && head4.slice(1) === 'PNG') return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (head4 === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp';
  return null;
}

function buildReceipt(file) {
  const contentType = sniffType(file.buffer);
  if (!contentType) throw httpError(400, 'Receipt must be a JPG, PNG, WEBP or PDF file');
  const fileName = path.basename(file.originalname || 'receipt').replace(/[^\w.\- ()]/g, '_').slice(0, 120) || 'receipt';
  return { data: file.buffer, contentType, fileName, size: file.size };
}

/* ---------- validation ---------- */

function parseExpense(body) {
  const b = body || {};

  const title = text(b.title);
  if (!title) throw httpError(400, 'Expense title is required');
  if (title.length > 120) throw httpError(400, 'Expense title is too long (max 120 characters)');

  const amount = toNumber(b.amount);
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw httpError(400, 'Amount must be greater than 0');
  }
  if (amount > 1000000000) throw httpError(400, 'Amount is too large');

  if (!PAYMENT_METHODS.includes(b.paymentMethod)) {
    throw httpError(400, `Payment method must be one of: ${PAYMENT_METHODS.join(', ')}`);
  }

  let expenseDate;
  if (!b.expenseDate) {
    expenseDate = todayRange().start;
  } else {
    const range = dayRange(b.expenseDate);
    if (!range) throw httpError(400, 'Expense date must be a valid date (YYYY-MM-DD)');
    if (range.start > todayRange().start) throw httpError(400, 'Expense date cannot be in the future');
    expenseDate = range.start;
  }

  const vendor = text(b.vendor);
  if (vendor.length > 120) throw httpError(400, 'Vendor / supplier is too long (max 120 characters)');

  const paidBy = text(b.paidBy);
  if (!paidBy) throw httpError(400, 'Paid by is required');
  if (paidBy.length > 100) throw httpError(400, 'Paid by is too long (max 100 characters)');

  const notes = text(b.notes);
  if (notes.length > 1000) throw httpError(400, 'Notes are too long (max 1000 characters)');

  return { title, amount: round2(amount), paymentMethod: b.paymentMethod, expenseDate, vendor, paidBy, notes };
}

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid expense id');
};
const adminSnapshot = (req) => ({ id: req.admin._id, name: req.admin.name });

/* ---------- handlers ---------- */

const createExpense = asyncHandler(async (req, res) => {
  const fields = parseExpense(req.body);
  const receipt = req.file ? buildReceipt(req.file) : null;
  const doc = await Expense.create({
    ...fields,
    ...(receipt ? { receipt } : {}),
    createdBy: adminSnapshot(req),
    updatedBy: adminSnapshot(req),
  });
  const entry = await Expense.findById(doc._id).lean(); // re-read so the file bytes are not sent back
  res.status(201).json({ entry });
});

const updateExpense = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const fields = parseExpense(req.body);
  const update = { $set: { ...fields, updatedBy: adminSnapshot(req) } };

  if (req.file) update.$set.receipt = buildReceipt(req.file); // replaces the old file
  else if (req.body && req.body.removeReceipt === 'true') update.$unset = { receipt: '' };

  const entry = await Expense.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true }).lean();
  if (!entry) throw httpError(404, 'Expense not found');
  res.json({ entry });
});

const deleteExpense = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await Expense.findByIdAndDelete(req.params.id).select('_id');
  if (!entry) throw httpError(404, 'Expense not found');
  res.json({ message: 'Expense deleted' });
});

const getExpense = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await Expense.findById(req.params.id).lean();
  if (!entry) throw httpError(404, 'Expense not found');
  res.json({ entry });
});

const getExpenses = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (req.query.paymentMethod) {
    if (!PAYMENT_METHODS.includes(req.query.paymentMethod)) throw httpError(400, 'Unknown payment method');
    filter.paymentMethod = req.query.paymentMethod;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
    filter.$or = [{ title: rx }, { vendor: rx }, { paidBy: rx }];
  }
  const range = {};
  if (req.query.from) {
    const r = dayRange(req.query.from);
    if (!r) throw httpError(400, 'From date must be in YYYY-MM-DD format');
    range.$gte = r.start;
  }
  if (req.query.to) {
    const r = dayRange(req.query.to);
    if (!r) throw httpError(400, 'To date must be in YYYY-MM-DD format');
    range.$lt = r.end;
  }
  if (Object.keys(range).length) filter.expenseDate = range;

  const now = new Date();
  const { start: todayStart, end: todayEnd } = todayRange();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const sum = async (match) => {
    const [row] = await Expense.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
    return row ? round2(row.total) : 0;
  };

  const [entries, total, filteredTotal, today, month] = await Promise.all([
    Expense.find(filter).sort({ expenseDate: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Expense.countDocuments(filter),
    sum(filter),
    sum({ expenseDate: { $gte: todayStart, $lt: todayEnd } }),
    sum({ expenseDate: { $gte: monthStart, $lt: nextMonth } }),
  ]);

  res.json({
    entries,
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    filteredTotal,
    summary: { today, month },
  });
});

// Streams the stored bill/receipt. Needs a logged-in session (route is protected).
const getReceipt = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const doc = await Expense.findById(req.params.id).select('+receipt.data');
  if (!doc || !doc.receipt || !doc.receipt.data) throw httpError(404, 'No receipt attached to this expense');

  const { data, contentType, fileName } = doc.receipt;
  res.set({
    'Content-Type': contentType,
    'Content-Length': data.length,
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(fileName || 'receipt')}`,
    'Cache-Control': 'private, max-age=300',
    'X-Content-Type-Options': 'nosniff',
  });
  res.send(data);
});

module.exports = { handleUpload, createExpense, updateExpense, deleteExpense, getExpense, getExpenses, getReceipt };
