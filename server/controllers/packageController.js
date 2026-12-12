const mongoose = require('mongoose');
const PackageCustomer = require('../models/PackageCustomer');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange, dayRange } = require('../utils/dates');
const { round2 } = require('../utils/stats');

const TIMINGS = ['Morning', 'Evening'];
const PLANS = ['Weekly', 'Monthly'];
const DISCOUNT_TYPES = ['Fixed', 'Percentage'];
const PAYMENT_MODES = ['Cash', 'UPI'];
const PAYMENT_STATUSES = ['Paid', 'Partial', 'Pending'];

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const text = (v) => (typeof v === 'string' ? v.trim() : '');
const num = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);
const isNum = (n) => typeof n === 'number' && Number.isFinite(n);

// Everything calculated (discount, final price, pending amount, payment status) is decided here,
// never taken from the browser.
function parsePackage(body) {
  const b = body || {};

  const customerName = text(b.customerName);
  if (!customerName) throw httpError(400, 'Customer name is required');
  if (customerName.length > 100) throw httpError(400, 'Customer name is too long (max 100 characters)');

  if (!TIMINGS.includes(b.packageTiming)) throw httpError(400, 'Package timing must be Morning or Evening');
  if (!PLANS.includes(b.planType)) throw httpError(400, 'Package plan must be Weekly or Monthly');

  const packageItems = text(b.packageItems);
  if (!packageItems) throw httpError(400, 'Package items are required');
  if (packageItems.length > 1000) throw httpError(400, 'Package items are too long (max 1000 characters)');

  // pricing
  const packagePrice = num(b.packagePrice);
  if (!isNum(packagePrice) || packagePrice <= 0) throw httpError(400, 'Package price must be greater than 0');
  if (packagePrice > 100000000) throw httpError(400, 'Package price is too large');

  if (!DISCOUNT_TYPES.includes(b.discountType)) throw httpError(400, 'Discount type must be Fixed or Percentage');
  const discountValue = b.discountValue === undefined || b.discountValue === null || b.discountValue === '' ? 0 : num(b.discountValue);
  if (!isNum(discountValue) || discountValue < 0) throw httpError(400, 'Discount must be 0 or more');
  if (b.discountType === 'Percentage' && discountValue > 100) throw httpError(400, 'Percentage discount cannot be more than 100');

  const discountAmount = round2(b.discountType === 'Percentage' ? (packagePrice * discountValue) / 100 : discountValue);
  if (discountAmount > packagePrice) throw httpError(400, 'Discount cannot be more than the package price');
  const finalPrice = round2(packagePrice - discountAmount);

  // dates
  const start = dayRange(b.startDate);
  if (!start) throw httpError(400, 'Start date is required (YYYY-MM-DD)');
  const end = dayRange(b.endDate);
  if (!end) throw httpError(400, 'End date is required (YYYY-MM-DD)');
  if (end.start < start.start) throw httpError(400, 'End date cannot be before the start date');

  const notes = text(b.notes);
  if (notes.length > 1000) throw httpError(400, 'Note is too long (max 1000 characters)');

  // payment
  if (!PAYMENT_MODES.includes(b.paymentMode)) throw httpError(400, 'Payment mode must be Cash or UPI');
  const paidAmount = b.paidAmount === undefined || b.paidAmount === null || b.paidAmount === '' ? 0 : num(b.paidAmount);
  if (!isNum(paidAmount) || paidAmount < 0) throw httpError(400, 'Paid amount must be 0 or more');
  if (round2(paidAmount) > finalPrice) throw httpError(400, 'Paid amount cannot be more than the final price');

  const paid = round2(paidAmount);
  const pendingAmount = round2(finalPrice - paid);
  const paymentStatus = pendingAmount === 0 ? 'Paid' : paid === 0 ? 'Pending' : 'Partial';

  return {
    customerName,
    packageTiming: b.packageTiming,
    packageItems,
    planType: b.planType,
    packagePrice: round2(packagePrice),
    discountType: b.discountType,
    discountValue: round2(discountValue),
    discountAmount,
    finalPrice,
    startDate: start.start,
    endDate: end.start,
    notes,
    paymentMode: b.paymentMode,
    paidAmount: paid,
    pendingAmount,
    paymentStatus,
  };
}

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid package customer id');
};
const adminSnapshot = (req) => ({ id: req.admin._id, name: req.admin.name });

const createPackage = asyncHandler(async (req, res) => {
  const entry = await PackageCustomer.create({
    ...parsePackage(req.body),
    createdBy: adminSnapshot(req),
    updatedBy: adminSnapshot(req),
  });
  res.status(201).json({ entry });
});

const updatePackage = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await PackageCustomer.findByIdAndUpdate(
    req.params.id,
    { $set: { ...parsePackage(req.body), updatedBy: adminSnapshot(req) } },
    { new: true, runValidators: true }
  );
  if (!entry) throw httpError(404, 'Package customer not found');
  res.json({ entry });
});

const getPackage = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await PackageCustomer.findById(req.params.id).lean();
  if (!entry) throw httpError(404, 'Package customer not found');
  res.json({ entry });
});

const getPackages = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (req.query.timing) {
    if (!TIMINGS.includes(req.query.timing)) throw httpError(400, 'Unknown timing');
    filter.packageTiming = req.query.timing;
  }
  if (req.query.plan) {
    if (!PLANS.includes(req.query.plan)) throw httpError(400, 'Unknown plan');
    filter.planType = req.query.plan;
  }
  if (req.query.paymentStatus) {
    if (!PAYMENT_STATUSES.includes(req.query.paymentStatus)) throw httpError(400, 'Unknown payment status');
    filter.paymentStatus = req.query.paymentStatus;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    filter.customerName = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
  }

  const { start: todayStart } = todayRange();

  const [entries, total, [money], activeCount] = await Promise.all([
    PackageCustomer.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    PackageCustomer.countDocuments(filter),
    PackageCustomer.aggregate([{ $group: { _id: null, paid: { $sum: '$paidAmount' }, pending: { $sum: '$pendingAmount' } } }]),
    PackageCustomer.countDocuments({ startDate: { $lte: todayStart }, endDate: { $gte: todayStart } }),
  ]);

  res.json({
    entries,
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    summary: {
      activePackages: activeCount,
      totalPaid: money ? round2(money.paid) : 0,
      totalPending: money ? round2(money.pending) : 0,
    },
  });
});

module.exports = { createPackage, updatePackage, getPackage, getPackages };
