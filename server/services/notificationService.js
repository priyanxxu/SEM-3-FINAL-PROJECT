const Notification = require('../models/Notification');

let ioInstance = null;

const setSocketIO = (io) => {
  ioInstance = io;
};

const getSocketIO = () => ioInstance;

const createNotification = async ({
  recipient,
  actor = null,
  type = 'system',
  title,
  message,
  link = '',
  metadata = {},
}) => {
  const notification = await Notification.create({
    recipient,
    actor,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (ioInstance) {
    const populated = await Notification.findById(notification._id)
      .populate('actor', 'name username avatar')
      .lean();
    ioInstance.to(`user:${recipient.toString()}`).emit('notification:new', populated);
  }

  return notification;
};

module.exports = { createNotification, setSocketIO, getSocketIO };
