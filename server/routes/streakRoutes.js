const express = require('express');
const { protect } = require('../middleware/auth');
const { getMyStreak } = require('../controllers/streakController');

const router = express.Router();
router.use(protect);
router.get('/', getMyStreak);

module.exports = router;
