const Bill = require('../models/Bill');

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

async function getSummary(start, end) {
  const [row] = await Bill.aggregate([
    { $match: { createdAt: { $gte: start, $lt: end } } },
    {
      $group: {
        _id: null,
        totalSales: { $sum: '$grandTotal' },
        billCount: { $sum: 1 },
        itemsSold: { $sum: { $sum: '$items.quantity' } },
      },
    },
  ]);
  const totalSales = row ? row.totalSales : 0;
  const billCount = row ? row.billCount : 0;
  const itemsSold = row ? row.itemsSold : 0;
  return {
    totalSales: round2(totalSales),
    billCount,
    itemsSold,
    averageBill: billCount ? round2(totalSales / billCount) : 0,
  };
}

const withItemCount = (bill) => ({
  ...bill,
  itemCount: (bill.items || []).reduce((sum, i) => sum + i.quantity, 0),
});

module.exports = { getSummary, withItemCount, round2 };
