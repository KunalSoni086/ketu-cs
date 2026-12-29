const Bill = require('../models/Bill');
const MenuItem = require('../models/MenuItem');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { todayRange } = require('../utils/dates');
const { round2 } = require('../utils/stats');

const PERIODS = ['today', 'month', 'overall'];

function periodRange(period) {
  const now = new Date();
  if (period === 'today') return todayRange();
  if (period === 'month') {
    return {
      start: new Date(now.getFullYear(), now.getMonth(), 1),
      end: new Date(now.getFullYear(), now.getMonth() + 1, 1),
    };
  }
  return null; // overall: every bill ever saved
}

// GET /api/reports/items?period=today|month|overall&includeUnsold=true
// For every menu item: in how many bills it appeared, total quantity sold and revenue.
const getItemSales = asyncHandler(async (req, res) => {
  const period = req.query.period || 'today';
  if (!PERIODS.includes(period)) throw httpError(400, 'Period must be today, month or overall');
  const includeUnsold = req.query.includeUnsold === 'true';

  const range = periodRange(period);
  const match = range ? { createdAt: { $gte: range.start, $lt: range.end } } : {};

  const [rows, billCount, menuItems] = await Promise.all([
    Bill.aggregate([
      { $match: match },
      { $sort: { createdAt: 1 } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.itemId',
          snapshotName: { $last: '$items.name' },
          // a bill holds each item once (quantities are merged when billing), so this is the number of bills
          timesBilled: { $sum: 1 },
          quantitySold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.total' },
        },
      },
      { $lookup: { from: MenuItem.collection.name, localField: '_id', foreignField: '_id', as: 'menu' } },
      {
        $project: {
          name: { $ifNull: [{ $arrayElemAt: ['$menu.name', 0] }, '$snapshotName'] },
          category: { $ifNull: [{ $arrayElemAt: ['$menu.category', 0] }, 'Removed items'] },
          timesBilled: 1,
          quantitySold: 1,
          revenue: 1,
        },
      },
      { $sort: { quantitySold: -1, timesBilled: -1, name: 1 } },
    ]),
    Bill.countDocuments(match),
    includeUnsold ? MenuItem.find().lean() : Promise.resolve([]),
  ]);

  const items = rows.map((r) => ({
    itemId: r._id,
    name: r.name,
    category: r.category,
    timesBilled: r.timesBilled,
    quantitySold: r.quantitySold,
    revenue: round2(r.revenue),
  }));

  if (includeUnsold) {
    const sold = new Set(items.map((i) => String(i.itemId)));
    menuItems
      .filter((m) => !sold.has(String(m._id)))
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((m) => items.push({ itemId: m._id, name: m.name, category: m.category, timesBilled: 0, quantitySold: 0, revenue: 0 }));
  }

  res.json({
    period,
    range: range ? { from: range.start, to: range.end } : null,
    totals: {
      billCount,
      itemsSold: rows.reduce((s, r) => s + r.quantitySold, 0),
      revenue: round2(rows.reduce((s, r) => s + r.revenue, 0)),
      distinctItems: rows.length,
    },
    items,
  });
});

module.exports = { getItemSales };
