const router = require('express').Router();
const {
  handleUpload, createExpense, updateExpense, deleteExpense, getExpense, getExpenses, getReceipt,
} = require('../controllers/expenseController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/').get(getExpenses).post(handleUpload, createExpense);
router.get('/:id/receipt', getReceipt);
router.route('/:id').get(getExpense).put(handleUpload, updateExpense).delete(deleteExpense);

module.exports = router;
