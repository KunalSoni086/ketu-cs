// const mongoose = require('mongoose');
// const Bill = require('../models/Bill');
// const MenuItem = require('../models/MenuItem');
// const Counter = require('../models/Counter');
// const asyncHandler = require('../utils/asyncHandler');
// const httpError = require('../utils/httpError');
// const { todayRange, dayRange } = require('../utils/dates');
// const { getSummary, withItemCount, round2 } = require('../utils/stats');

// const MAX_QTY = 99;

// async function nextBillNumber() {
//   const counter = await Counter.findOneAndUpdate(
//     { _id: 'bill' },
//     { $inc: { seq: 1 } },
//     { new: true, upsert: true }
//   );
//   return `KC-${String(counter.seq).padStart(6, '0')}`;
// }

// // Totals are always computed here from database prices. Prices sent by the client are ignored.
// const createBill = asyncHandler(async (req, res) => {
//   const { items, requestId } = req.body || {};

//   if (!Array.isArray(items) || items.length === 0) throw httpError(400, 'Cart is empty');
//   if (items.length > 100) throw httpError(400, 'Too many line items');
//   if (requestId !== undefined && (typeof requestId !== 'string' || requestId.length < 8 || requestId.length > 100)) {
//     throw httpError(400, 'Invalid request id');
//   }

//   if (requestId) {
//     const existing = await Bill.findOne({ requestId });
//     if (existing) return res.status(200).json({ bill: existing, duplicate: true });
//   }

//   const wanted = new Map();
//   for (const line of items) {
//     const id = line && line.itemId;
//     const qty = line && line.quantity;
//     if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid item in cart');
//     if (!Number.isInteger(qty) || qty < 1) throw httpError(400, 'Quantity must be a whole number of at least 1');
//     wanted.set(id, (wanted.get(id) || 0) + qty);
//   }
//   for (const qty of wanted.values()) {
//     if (qty > MAX_QTY) throw httpError(400, `Maximum quantity per item is ${MAX_QTY}`);
//   }

//   const ids = [...wanted.keys()];
//   const menuItems = await MenuItem.find({ _id: { $in: ids } });
//   if (menuItems.length !== ids.length) throw httpError(400, 'One or more items no longer exist');

//   const unavailable = menuItems.filter((m) => !m.isAvailable);
//   if (unavailable.length) {
//     throw httpError(409, `Currently unavailable: ${unavailable.map((m) => m.name).join(', ')}`);
//   }

//   const byId = new Map(menuItems.map((m) => [String(m._id), m]));
//   const lines = ids.map((id) => {
//     const m = byId.get(id);
//     const quantity = wanted.get(id);
//     return { itemId: m._id, name: m.name, price: m.price, quantity, total: round2(m.price * quantity) };
//   });

//   const subtotal = round2(lines.reduce((sum, l) => sum + l.total, 0));
//   const billNumber = await nextBillNumber();

//   try {
//     const bill = await Bill.create({
//       billNumber,
//       items: lines,
//       subtotal,
//       grandTotal: subtotal,
//       ...(requestId ? { requestId } : {}),
//     });
//     res.status(201).json({ bill });
//   } catch (err) {
//     if (err.code === 11000 && requestId) {
//       const existing = await Bill.findOne({ requestId });
//       if (existing) return res.status(200).json({ bill: existing, duplicate: true });
//     }
//     throw err;
//   }
// });

// const getBills = asyncHandler(async (req, res) => {
//   const page = Math.max(1, parseInt(req.query.page, 10) || 1);
//   const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
//   const filter = {};

//   if (typeof req.query.search === 'string' && req.query.search.trim()) {
//     const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
//     filter.billNumber = { $regex: escaped, $options: 'i' };
//   }
//   if (req.query.date) {
//     const range = dayRange(req.query.date);
//     if (!range) throw httpError(400, 'Date must be in YYYY-MM-DD format');
//     filter.createdAt = { $gte: range.start, $lt: range.end };
//   }

//   const [bills, total] = await Promise.all([
//     Bill.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
//     Bill.countDocuments(filter),
//   ]);

//   res.json({
//     bills: bills.map(withItemCount),
//     page,
//     limit,
//     total,
//     pages: Math.max(1, Math.ceil(total / limit)),
//   });
// });

// const getBillById = asyncHandler(async (req, res) => {
//   if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid bill id');
//   const bill = await Bill.findById(req.params.id).lean();
//   if (!bill) throw httpError(404, 'Bill not found');
//   res.json({ bill: withItemCount(bill) });
// });

// const getTodaySummary = asyncHandler(async (req, res) => {
//   const { start, end } = todayRange();
//   res.json({ summary: await getSummary(start, end) });
// });

// module.exports = { createBill, getBills, getBillById, getTodaySummary };



























































const mongoose = require('mongoose');
const Bill = require('../models/Bill');
const MenuItem = require('../models/MenuItem');
const Counter = require('../models/Counter');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange, dayRange } = require('../utils/dates');
const { getSummary, withItemCount, round2 } = require('../utils/stats');

const MAX_QTY = 99;

async function nextBillNumber() {
  const counter = await Counter.findOneAndUpdate(
    { _id: 'bill' },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );

  return `KC-${String(counter.seq).padStart(6, '0')}`;
}

// Create Bill
const createBill = asyncHandler(async (req, res) => {
  const {
    items,
    requestId,
    paymentMethod = 'cash',
    cashAmount,
    upiAmount,
  } = req.body || {};

  // Validate cart
  if (!Array.isArray(items) || items.length === 0) {
    throw httpError(400, 'Cart is empty');
  }

  if (items.length > 100) {
    throw httpError(400, 'Too many line items');
  }

  // Validate request ID
  if (
    requestId !== undefined &&
    (typeof requestId !== 'string' ||
      requestId.length < 8 ||
      requestId.length > 100)
  ) {
    throw httpError(400, 'Invalid request id');
  }

  // Check duplicate request
  if (requestId) {
    const existing = await Bill.findOne({ requestId });

    if (existing) {
      return res.status(200).json({
        bill: existing,
        duplicate: true,
      });
    }
  }

  // Validate payment method
  if (!['cash', 'upi', 'split'].includes(paymentMethod)) {
    throw httpError(400, 'Invalid payment method');
  }

  // Validate cart quantities
  const wanted = new Map();

  for (const line of items) {
    const id = line && line.itemId;
    const qty = line && line.quantity;

    if (typeof id !== 'string' || !mongoose.isValidObjectId(id)) {
      throw httpError(400, 'Invalid item in cart');
    }

    if (!Number.isInteger(qty) || qty < 1) {
      throw httpError(400, 'Quantity must be a whole number of at least 1');
    }

    wanted.set(id, (wanted.get(id) || 0) + qty);
  }

  for (const qty of wanted.values()) {
    if (qty > MAX_QTY) {
      throw httpError(400, `Maximum quantity per item is ${MAX_QTY}`);
    }
  }

  // Get menu items from database
  const ids = [...wanted.keys()];

  const menuItems = await MenuItem.find({
    _id: { $in: ids },
  });

  if (menuItems.length !== ids.length) {
    throw httpError(400, 'One or more items no longer exist');
  }

  // Check availability
  const unavailable = menuItems.filter((m) => !m.isAvailable);

  if (unavailable.length) {
    throw httpError(
      409,
      `Currently unavailable: ${unavailable.map((m) => m.name).join(', ')}`
    );
  }

  // Calculate bill using database prices
  const byId = new Map(
    menuItems.map((m) => [String(m._id), m])
  );

  const lines = ids.map((id) => {
    const m = byId.get(id);
    const quantity = wanted.get(id);

    return {
      itemId: m._id,
      name: m.name,
      price: m.price,
      quantity,
      total: round2(m.price * quantity),
    };
  });

  const subtotal = round2(
    lines.reduce((sum, l) => sum + l.total, 0)
  );

  // --------------------------------
  // PAYMENT VALIDATION
  // --------------------------------

  const cash = Number(cashAmount ?? 0);
  const upi = Number(upiAmount ?? 0);

  if (
    !Number.isFinite(cash) ||
    !Number.isFinite(upi) ||
    cash < 0 ||
    upi < 0
  ) {
    throw httpError(400, 'Invalid payment amounts');
  }

  if (
    paymentMethod === 'cash' &&
    (cash !== subtotal || upi !== 0)
  ) {
    throw httpError(400, 'Cash amount must equal the bill total');
  }

  if (
    paymentMethod === 'upi' &&
    (upi !== subtotal || cash !== 0)
  ) {
    throw httpError(400, 'UPI amount must equal the bill total');
  }

  if (
    paymentMethod === 'split' &&
    Math.round((cash + upi) * 100) !==
      Math.round(subtotal * 100)
  ) {
    throw httpError(
      400,
      `Cash and UPI amounts must equal ${subtotal}`
    );
  }

  // --------------------------------
  // CREATE BILL
  // --------------------------------

  const billNumber = await nextBillNumber();

  try {
    const bill = await Bill.create({
      billNumber,
      items: lines,
      subtotal,
      grandTotal: subtotal,

      // Payment details
      paymentMethod,
      cashAmount: cash,
      upiAmount: upi,

      ...(requestId ? { requestId } : {}),
    });

    res.status(201).json({ bill });

  } catch (err) {
    if (err.code === 11000 && requestId) {
      const existing = await Bill.findOne({ requestId });

      if (existing) {
        return res.status(200).json({
          bill: existing,
          duplicate: true,
        });
      }
    }

    throw err;
  }
});

// Get Bills
const getBills = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.billNumber = { $regex: escaped, $options: 'i' };
  }

  if (req.query.date) {
    const range = dayRange(req.query.date);

    if (!range) {
      throw httpError(400, 'Date must be in YYYY-MM-DD format');
    }

    filter.createdAt = {
      $gte: range.start,
      $lt: range.end,
    };
  }

  const [bills, total] = await Promise.all([
    Bill.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),

    Bill.countDocuments(filter),
  ]);

  res.json({
    bills: bills.map(withItemCount),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  });
});

// Get Bill By ID
const getBillById = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw httpError(400, 'Invalid bill id');
  }

  const bill = await Bill.findById(req.params.id).lean();

  if (!bill) {
    throw httpError(404, 'Bill not found');
  }

  res.json({
    bill: withItemCount(bill),
  });
});

// Today's Summary
const getTodaySummary = asyncHandler(async (req, res) => {
  const { start, end } = todayRange();

  res.json({
    summary: await getSummary(start, end),
  });
});

module.exports = {
  createBill,
  getBills,
  getBillById,
  getTodaySummary,
};
