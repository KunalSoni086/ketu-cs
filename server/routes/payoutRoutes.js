const router = require('express').Router();
const { createPayout, updatePayout, deletePayout, getPayout, getPayouts } = require('../controllers/payoutController');
const { protect } = require('../middleware/authMiddleware');
const requirePayoutAccess = require('../middleware/payoutAccess');

router.use(protect, requirePayoutAccess); // logged in AND the one allowed admin
router.route('/').get(getPayouts).post(createPayout);
router.route('/:id').get(getPayout).put(updatePayout).delete(deletePayout);

module.exports = router;
