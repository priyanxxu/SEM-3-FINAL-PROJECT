const { Server } = require('socket.io');
const env = require('../config/env');
const User = require('../models/User');
const { verifyToken } = require('../utils/jwt');
const { setSocketIO } = require('../services/notificationService');
const { registerRoomHandlers } = require('./roomSocket');

const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientUrls,
      credentials: true,
    },
    pingTimeout: 25000,
  });

  io.use(async (socket, next) => {
    try {
      const authToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!authToken) {
        return next(new Error('Authentication token required'));
      }
      const decoded = verifyToken(authToken);
      const user = await User.findById(decoded.id).select('name username avatar role isActive');
      if (!user || !user.isActive) {
        return next(new Error('User not found or inactive'));
      }
      socket.user = user;
      return next();
    } catch (_err) {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);
    registerRoomHandlers(io, socket);
  });

  setSocketIO(io);
  return io;
};

module.exports = initSocket;
