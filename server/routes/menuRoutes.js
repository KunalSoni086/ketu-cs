const router = require('express').Router();
const { getMenu, getCategories } = require('../controllers/menuController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.get('/categories', getCategories);
router.get('/', getMenu);

module.exports = router;
