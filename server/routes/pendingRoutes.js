const router = require('express').Router();
const { createPayment, updatePayment, getPayment, getPayments } = require('../controllers/pendingController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/').get(getPayments).post(createPayment);
router.route('/:id').get(getPayment).put(updatePayment); // add and edit only: there is no delete route

module.exports = router;
