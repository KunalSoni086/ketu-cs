const mongoose = require('mongoose');
const PendingPayment = require('../models/PendingPayment');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange, dayRange } = require('../utils/dates');
const { round2 } = require('../utils/stats');

const STATUSES = ['pending', 'paid'];
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toNumber = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);

function parsePayment(body) {
  const b = body || {};

  let date;
  if (b.date === undefined || b.date === null || b.date === '') {
    date = todayRange().start;
  } else {
    const range = dayRange(b.date);
    if (!range) throw httpError(400, 'Date must be a valid date (YYYY-MM-DD)');
    date = range.start;
  }

  const designation = typeof b.designation === 'string' ? b.designation.trim() : '';
  if (!designation) throw httpError(400, 'Designation is required');
  if (designation.length > 80) throw httpError(400, 'Designation is too long (max 80 characters)');

  const personName = typeof b.personName === 'string' ? b.personName.trim() : '';
  if (!personName) throw httpError(400, 'Person name is required');
  if (personName.length > 100) throw httpError(400, 'Person name is too long (max 100 characters)');

  const contactNo = typeof b.contactNo === 'string' ? b.contactNo.trim() : '';
  if (contactNo) {
    const digits = contactNo.replace(/\D/g, '').length;
    if (!/^[+()\d\s-]{7,20}$/.test(contactNo) || digits < 7 || digits > 15) {
      throw httpError(400, 'Contact number is not valid');
    }
  }

  const status = b.status === undefined || b.status === '' ? 'pending' : b.status;
  if (!STATUSES.includes(status)) throw httpError(400, 'Status must be paid or pending');

  const paymentNotes = typeof b.paymentNotes === 'string' ? b.paymentNotes.trim() : '';
  if (paymentNotes.length > 500) throw httpError(400, 'Payment notes are too long (max 500 characters)');

  const amount = toNumber(b.totalAmount);
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw httpError(400, 'Total amount must be greater than 0');
  }
  if (amount > 1000000000) throw httpError(400, 'Total amount is too large');

  return { date, designation, personName, contactNo, status, paymentNotes, totalAmount: round2(amount) };
}

const createPayment = asyncHandler(async (req, res) => {
  const entry = await PendingPayment.create(parsePayment(req.body));
  res.status(201).json({ entry });
});

const updatePayment = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid id');
  const entry = await PendingPayment.findByIdAndUpdate(req.params.id, parsePayment(req.body), {
    new: true,
    runValidators: true,
  });
  if (!entry) throw httpError(404, 'Entry not found');
  res.json({ entry });
});

const getPayment = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid id');
  const entry = await PendingPayment.findById(req.params.id).lean();
  if (!entry) throw httpError(404, 'Entry not found');
  res.json({ entry });
});

const getPayments = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (req.query.status) {
    if (!STATUSES.includes(req.query.status)) throw httpError(400, 'Status must be paid or pending');
    filter.status = req.query.status;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
    filter.$or = [{ personName: rx }, { designation: rx }, { contactNo: rx }];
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
  if (Object.keys(range).length) filter.date = range;

  const [entries, total, byStatus] = await Promise.all([
    PendingPayment.find(filter).sort({ date: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    PendingPayment.countDocuments(filter),
    PendingPayment.aggregate([{ $group: { _id: '$status', amount: { $sum: '$totalAmount' }, count: { $sum: 1 } } }]),
  ]);

  const pick = (s) => {
    const row = byStatus.find((r) => r._id === s);
    return { amount: row ? round2(row.amount) : 0, count: row ? row.count : 0 };
  };

  res.json({
    entries,
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    summary: { pending: pick('pending'), paid: pick('paid') }, // across all records, ignoring filters
  });
});

module.exports = { createPayment, updatePayment, getPayment, getPayments };
