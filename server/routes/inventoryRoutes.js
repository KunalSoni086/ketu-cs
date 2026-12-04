const router = require('express').Router();
const {
  createEntry, getEntries, getEntry, updateEntry, deleteEntry, getSuggestions, getDashboard,
} = require('../controllers/inventoryController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/dashboard/stats', getDashboard); // keep above '/:id'
router.get('/suggestions', getSuggestions);
router.route('/').get(getEntries).post(createEntry);
router.route('/:id').get(getEntry).put(updateEntry).delete(deleteEntry);

module.exports = router;
