const express = require('express');
const { protect } = require('../middleware/auth');
const { getDashboardData } = require('../controllers/dashboardController');

const router = express.Router();
router.use(protect);
router.get('/', getDashboardData);

module.exports = router;
