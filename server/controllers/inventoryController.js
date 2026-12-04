const mongoose = require('mongoose');
const InventoryItem = require('../models/InventoryItem');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange, dayRange, ymd } = require('../utils/dates');
const { round2 } = require('../utils/stats');

const toNumber = (v) => (typeof v === 'string' && v.trim() !== '' ? Number(v) : v);
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function parseEntry(body) {
  const b = body || {};

  const itemName = typeof b.itemName === 'string' ? b.itemName.trim() : '';
  if (!itemName) throw httpError(400, 'Item name is required');
  if (itemName.length > 100) throw httpError(400, 'Item name is too long (max 100 characters)');

  const quantity = toNumber(b.quantity);
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) {
    throw httpError(400, 'Quantity must be greater than 0');
  }
  if (quantity > 1000000) throw httpError(400, 'Quantity is too large');

  const purchasePrice = toNumber(b.purchasePrice);
  if (typeof purchasePrice !== 'number' || !Number.isFinite(purchasePrice) || purchasePrice < 0) {
    throw httpError(400, 'Purchase price must be 0 or more');
  }
  if (purchasePrice > 10000000) throw httpError(400, 'Purchase price is too large');

  let purchaseDate;
  if (b.purchaseDate === undefined || b.purchaseDate === null || b.purchaseDate === '') {
    purchaseDate = todayRange().start;
  } else {
    const range = dayRange(b.purchaseDate);
    if (!range) throw httpError(400, 'Purchase date must be a valid date (YYYY-MM-DD)');
    if (range.start > todayRange().start) throw httpError(400, 'Purchase date cannot be in the future');
    purchaseDate = range.start;
  }

  const notes = typeof b.notes === 'string' ? b.notes.trim() : '';
  if (notes.length > 500) throw httpError(400, 'Notes are too long (max 500 characters)');

  const purchaseLocation = typeof b.purchaseLocation === 'string' ? b.purchaseLocation.trim() : '';
  if (purchaseLocation.length > 100) throw httpError(400, 'Purchase location is too long (max 100 characters)');

  const qty = Math.round(quantity * 1000) / 1000;
  return { itemName, quantity: qty, purchasePrice: round2(purchasePrice), totalCost: round2(qty * purchasePrice), purchaseDate, notes, purchaseLocation };
}

const assertId = (id) => {
  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid inventory id');
};

const createEntry = asyncHandler(async (req, res) => {
  const entry = await InventoryItem.create(parseEntry(req.body));
  res.status(201).json({ entry });
});

const getEntries = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const filter = {};

  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: 'i' };
    filter.$or = [{ itemName: rx }, { purchaseLocation: rx }];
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
  if (Object.keys(range).length) filter.purchaseDate = range;

  const [entries, total, [sum]] = await Promise.all([
    InventoryItem.find(filter).sort({ purchaseDate: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    InventoryItem.countDocuments(filter),
    InventoryItem.aggregate([{ $match: filter }, { $group: { _id: null, spend: { $sum: '$totalCost' } } }]),
  ]);

  res.json({
    entries,
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
    totalSpend: sum ? round2(sum.spend) : 0,
  });
});

const getEntry = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await InventoryItem.findById(req.params.id).lean();
  if (!entry) throw httpError(404, 'Inventory entry not found');
  res.json({ entry });
});

const updateEntry = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await InventoryItem.findByIdAndUpdate(req.params.id, parseEntry(req.body), {
    new: true,
    runValidators: true,
  });
  if (!entry) throw httpError(404, 'Inventory entry not found');
  res.json({ entry });
});

const deleteEntry = asyncHandler(async (req, res) => {
  assertId(req.params.id);
  const entry = await InventoryItem.findByIdAndDelete(req.params.id);
  if (!entry) throw httpError(404, 'Inventory entry not found');
  res.json({ message: 'Entry deleted' });
});

// Past item names and locations, used for autocomplete in the form.
const getSuggestions = asyncHandler(async (req, res) => {
  const [names, locations] = await Promise.all([
    InventoryItem.distinct('itemName'),
    InventoryItem.distinct('purchaseLocation'),
  ]);
  const sort = (arr) => arr.filter(Boolean).sort((a, b) => a.localeCompare(b));
  res.json({ itemNames: sort(names), locations: sort(locations) });
});

const getDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const monthStart = new Date(y, m, 1);
  const nextMonth = new Date(y, m + 1, 1);
  const lastMonthStart = new Date(y, m - 1, 1);
  const sixStart = new Date(y, m - 5, 1);
  const thirtyStart = new Date(y, m, now.getDate() - 29);
  const tz = process.env.TZ || 'Asia/Kolkata';

  const sumRange = async (from, to) => {
    const match = from || to ? { purchaseDate: { ...(from && { $gte: from }), ...(to && { $lt: to }) } } : {};
    const [row] = await InventoryItem.aggregate([
      { $match: match },
      { $group: { _id: null, spend: { $sum: '$totalCost' }, entries: { $sum: 1 } } },
    ]);
    return { spend: row ? round2(row.spend) : 0, entries: row ? row.entries : 0 };
  };

  const [allTime, thisMonth, lastMonth, uniqueRows, monthly, topItems, topLocations, recent] = await Promise.all([
    sumRange(null, null),
    sumRange(monthStart, nextMonth),
    sumRange(lastMonthStart, monthStart),
    InventoryItem.aggregate([{ $group: { _id: { $toLower: '$itemName' } } }, { $count: 'n' }]),
    InventoryItem.aggregate([
      { $match: { purchaseDate: { $gte: sixStart, $lt: nextMonth } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$purchaseDate', timezone: tz } },
          spend: { $sum: '$totalCost' },
          entries: { $sum: 1 },
        },
      },
    ]),
    InventoryItem.aggregate([
      { $match: { purchaseDate: { $gte: thirtyStart, $lt: nextMonth } } },
      {
        $group: {
          _id: { $toLower: '$itemName' },
          name: { $first: '$itemName' },
          spend: { $sum: '$totalCost' },
          purchases: { $sum: 1 },
        },
      },
      { $sort: { spend: -1 } },
      { $limit: 5 },
    ]),
    InventoryItem.aggregate([
      { $match: { purchaseDate: { $gte: thirtyStart, $lt: nextMonth }, purchaseLocation: { $ne: '' } } },
      {
        $group: {
          _id: { $toLower: '$purchaseLocation' },
          name: { $first: '$purchaseLocation' },
          spend: { $sum: '$totalCost' },
          purchases: { $sum: 1 },
        },
      },
      { $sort: { spend: -1 } },
      { $limit: 5 },
    ]),
    InventoryItem.find().sort({ purchaseDate: -1, createdAt: -1 }).limit(6).lean(),
  ]);

  const byMonth = new Map(monthly.map((r) => [r._id, r]));
  const months = [];
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(y, m - 5 + i, 1);
    const key = ymd(d).slice(0, 7);
    const row = byMonth.get(key);
    months.push({
      month: key,
      label: d.toLocaleDateString('en-IN', { month: 'short' }),
      spend: row ? round2(row.spend) : 0,
      entries: row ? row.entries : 0,
    });
  }

  const round = (rows) => rows.map((r) => ({ name: r.name, spend: round2(r.spend), purchases: r.purchases }));

  res.json({
    totals: {
      allTimeSpend: allTime.spend,
      allTimeEntries: allTime.entries,
      thisMonthSpend: thisMonth.spend,
      thisMonthEntries: thisMonth.entries,
      lastMonthSpend: lastMonth.spend,
      uniqueItems: uniqueRows[0] ? uniqueRows[0].n : 0,
    },
    months,
    topItems: round(topItems),
    topLocations: round(topLocations),
    recent,
  });
});

module.exports = { createEntry, getEntries, getEntry, updateEntry, deleteEntry, getSuggestions, getDashboard };
