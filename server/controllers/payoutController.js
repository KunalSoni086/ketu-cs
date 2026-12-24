const mongoose = require('mongoose');
const Payout = require('../models/Payout');
const { PAYMENT_TYPES, PAYMENT_MODES } = require('../models/Payout');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange, dayRange } = require('../utils/dates');
const { round2 } = require('../utils/stats');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);

function parsePayout(body) {
  const b = body || {};

  let paymentDate;
  if (!b.paymentDate) {
    paymentDate = todayRange().start;
  } else {
    const range = dayRange(b.paymentDate);
    if (!range) throw httpError(400, 'Payment date must be a valid date (YYYY-MM-DD)');
    if (range.start > todayRange().start) throw httpError(400, 'Payment date cannot be in the future');
    paymentDate = range.start;
  }

  if (!PAYMENT_TYPES.includes(b.paymentType)) {
    throw httpError(400, `Payment type must be one of: ${PAYMENT_TYPES.join(', ')}`);
  }

  const receiverDesignation = text(b.receiverDesignation);
  if (receiverDesignation.length > 80) throw httpError(400, 'Receiver designation is too long (max 80 characters)');

  const receiverName = text(b.receiverName);
  if (!receiverName) throw httpError(400, 'Receiver name is required');
  if (receiverName.length > 100) throw httpError(400, 'Receiver name is too long (max 100 characters)');

  const amount = num(b.amount);
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) {
    throw httpError(400, 'Amount must be greater than 0');
  }
  if (amount > 1000000000) throw httpError(400, 'Amount is too large');

  if (!PAYMENT_MODES.includes(b.paymentMode)) throw httpError(400, 'Payment mode must be Cash or UPI');

  const purpose = text(b.purpose);
  if (purpose.length > 500) throw httpError(400, 'Purpose is too long (max 500 characters)');

  return {
    paymentDate,
    paymentType: b.paymentType,
    receiverDesignation,
    receiverName,
    amount: round2(amount),
    paymentMode: b.paymentMode,
    purpose,
  };
}

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid payout id');
};

const createPayout = asyncHandler(async (req, res) => {
  const entry = await Payout.create(parsePayout(req.body));
  res.status(201).json({ entry });
});

const updatePayout = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await Payout.findByIdAndUpdate(req.params.id, parsePayout(req.body), { new: true, runValidators: true });
  if (!entry) throw httpError(404, 'Payout not found');
  res.json({ entry });
});

const deletePayout = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await Payout.findByIdAndDelete(req.params.id);
  if (!entry) throw httpError(404, 'Payout not found');
  res.json({ message: 'Payout deleted' });
});

const getPayout = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await Payout.findById(req.params.id).lean();
  if (!entry) throw httpError(404, 'Payout not found');
  res.json({ entry });
});

const getPayouts = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (req.query.paymentType) {
    if (!PAYMENT_TYPES.includes(req.query.paymentType)) throw httpError(400, 'Unknown payment type');
    filter.paymentType = req.query.paymentType;
  }
  if (req.query.paymentMode) {
    if (!PAYMENT_MODES.includes(req.query.paymentMode)) throw httpError(400, 'Unknown payment mode');
    filter.paymentMode = req.query.paymentMode;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
    filter.$or = [{ receiverName: rx }, { receiverDesignation: rx }, { purpose: rx }];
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
  if (Object.keys(range).length) filter.paymentDate = range;

  const now = new Date();
  const { start: todayStart, end: todayEnd } = todayRange();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const sum = async (match) => {
    const [row] = await Payout.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: '$amount' } } }]);
    return row ? round2(row.total) : 0;
  };

  const [entries, total, filteredTotal, today, month] = await Promise.all([
    Payout.find(filter).sort({ paymentDate: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Payout.countDocuments(filter),
    sum(filter),
    sum({ paymentDate: { $gte: todayStart, $lt: todayEnd } }),
    sum({ paymentDate: { $gte: monthStart, $lt: nextMonth } }),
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

module.exports = { createPayout, updatePayout, deletePayout, getPayout, getPayouts };
