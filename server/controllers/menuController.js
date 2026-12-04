const MenuItem = require('../models/MenuItem');
const asyncHandler = require('../utils/asyncHandler');
const { CATEGORIES } = require('../config/constants');

const getMenu = asyncHandler(async (req, res) => {
  const filter = { isAvailable: true };
  if (typeof req.query.category === 'string' && CATEGORIES.includes(req.query.category)) {
    filter.category = req.query.category;
  }
  if (typeof req.query.search === 'string' && req.query.search.trim()) {
    const escaped = req.query.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.name = { $regex: escaped, $options: 'i' };
  }

  const items = await MenuItem.find(filter).lean();
  items.sort(
    (a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.sortOrder - b.sortOrder
  );
  res.json({ items });
});

const getCategories = asyncHandler(async (req, res) => {
  const counts = await MenuItem.aggregate([
    { $match: { isAvailable: true } },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [c._id, c.count]));
  res.json({ categories: CATEGORIES.map((name) => ({ name, count: map[name] || 0 })) });
});

module.exports = { getMenu, getCategories };
