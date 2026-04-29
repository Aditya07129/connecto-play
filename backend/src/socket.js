const jwt = require('jsonwebtoken');
const config = require('./config/env');
const chatService = require('./services/chatService');
const logger = require('./utils/logger');

function setupSocket(io) {
  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      socket.userId = decoded.userId;
      socket.userRole = decoded.role;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.userId}`);

    // Join user's personal room
    socket.join(`user:${socket.userId}`);

    // ==================== CHAT ====================

    socket.on('chat:join', async ({ chatId }) => {
      try {
        socket.join(`chat:${chatId}`);
        logger.debug(`User ${socket.userId} joined chat ${chatId}`);
      } catch (error) {
        socket.emit('error', { message: 'Failed to join chat' });
      }
    });

    socket.on('chat:leave', ({ chatId }) => {
      socket.leave(`chat:${chatId}`);
    });

    socket.on('chat:message', async ({ chatId, content }) => {
      try {
        const message = await chatService.sendMessage(chatId, socket.userId, content);
        io.to(`chat:${chatId}`).emit('chat:message', message);
      } catch (error) {
        socket.emit('error', { message: 'Failed to send message' });
      }
    });

    socket.on('chat:typing', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('chat:typing', {
        userId: socket.userId,
        chatId,
      });
    });

    socket.on('chat:stop-typing', ({ chatId }) => {
      socket.to(`chat:${chatId}`).emit('chat:stop-typing', {
        userId: socket.userId,
        chatId,
      });
    });

    // ==================== MATCH / SCORE ====================

    socket.on('score:subscribe', ({ matchId }) => {
      socket.join(`match:${matchId}`);
      logger.debug(`User ${socket.userId} subscribed to match ${matchId} scores`);
    });

    socket.on('score:unsubscribe', ({ matchId }) => {
      socket.leave(`match:${matchId}`);
    });

    socket.on('match:subscribe', ({ matchId }) => {
      socket.join(`match:${matchId}`);
    });

    // ==================== DISCONNECT ====================

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.userId}`);
    });
  });

  return io;
}

module.exports = setupSocket;
