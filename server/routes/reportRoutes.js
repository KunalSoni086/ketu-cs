const router = require('express').Router();
const { getItemSales } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');

router.get('/items', protect, getItemSales);

module.exports = router;
