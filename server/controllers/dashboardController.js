const Bill = require('../models/Bill');
const asyncHandler = require('../utils/asyncHandler');
const { todayRange, ymd } = require('../utils/dates');
const { getSummary, withItemCount, round2 } = require('../utils/stats');

const getStats = asyncHandler(async (req, res) => {
  const { start, end } = todayRange();
  const weekStart = new Date(start.getFullYear(), start.getMonth(), start.getDate() - 6);
  const tz = process.env.TZ || 'Asia/Kolkata';

  const [today, recent, weekly, topItems] = await Promise.all([
    getSummary(start, end),
    Bill.find().sort({ createdAt: -1, _id: -1 }).limit(6).lean(),
    Bill.aggregate([
      { $match: { createdAt: { $gte: weekStart, $lt: end } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: tz } },
          sales: { $sum: '$grandTotal' },
          bills: { $sum: 1 },
        },
      },
    ]),
    Bill.aggregate([
      { $match: { createdAt: { $gte: start, $lt: end } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.name', quantity: { $sum: '$items.quantity' }, revenue: { $sum: '$items.total' } } },
      { $sort: { quantity: -1, revenue: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const byDay = new Map(weekly.map((w) => [w._id, w]));
  const week = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
    const key = ymd(d);
    const row = byDay.get(key);
    week.push({
      date: key,
      label: d.toLocaleDateString('en-IN', { weekday: 'short' }),
      sales: row ? round2(row.sales) : 0,
      bills: row ? row.bills : 0,
    });
  }

  res.json({
    today,
    recent: recent.map(withItemCount),
    week,
    topItems: topItems.map((t) => ({ name: t._id, quantity: t.quantity, revenue: round2(t.revenue) })),
  });
});

module.exports = { getStats };
