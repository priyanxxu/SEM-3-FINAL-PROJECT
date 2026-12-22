const express = require('express');
const { body } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  listRooms,
  createRoom,
  getRoomById,
  joinRoom,
  joinByInviteCode,
  leaveRoom,
  deleteRoom,
  updateRoom,
  getRoomMessages,
  postRoomMessage,
  inviteToRoom,
} = require('../controllers/roomController');

const router = express.Router();
router.use(protect);

router.get('/', listRooms);
router.post('/join-code', [body('inviteCode').trim().notEmpty()], validate, joinByInviteCode);

router.post(
  '/',
  [
    body('name').trim().isLength({ min: 3, max: 80 }).withMessage('Room name must be 3–80 chars.'),
    body('subject').trim().isLength({ min: 1, max: 50 }).withMessage('Subject is required.'),
    body('visibility').optional().isIn(['public', 'private']),
    body('maxParticipants').optional().isInt({ min: 2, max: 100 }),
  ],
  validate,
  createRoom
);

router.get('/:id', getRoomById);
router.put('/:id', updateRoom);
router.delete('/:id', deleteRoom);
router.post('/:id/join', joinRoom);
router.post('/:id/leave', leaveRoom);
router.post('/:id/invite', [body('username').trim().notEmpty()], validate, inviteToRoom);
router.get('/:id/messages', getRoomMessages);
router.post(
  '/:id/messages',
  [body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Message cannot be empty.')],
  validate,
  postRoomMessage
);

module.exports = router;
