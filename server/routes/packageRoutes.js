const router = require('express').Router();
const { createPackage, updatePackage, getPackage, getPackages } = require('../controllers/packageController');
const { protect } = require('../middleware/authMiddleware');

router.use(protect);
router.route('/').get(getPackages).post(createPackage);
router.route('/:id').get(getPackage).put(updatePackage); // add and edit only: there is no delete route

module.exports = router;
