const router = require('express').Router();
const { createBill, getBills, getBillById, getTodaySummary } = require('../controllers/billController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/today/summary', getTodaySummary); // must stay above '/:id'
router.route('/').get(getBills).post(createBill);
router.get('/:id', getBillById);

module.exports = router;
