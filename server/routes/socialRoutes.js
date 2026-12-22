const express = require('express');
const { protect } = require('../middleware/auth');
const { toggleFollow, getActivityFeed } = require('../controllers/socialController');

const router = express.Router();
router.use(protect);

router.post('/follow/:userId', toggleFollow);
router.get('/feed', getActivityFeed);

module.exports = router;
