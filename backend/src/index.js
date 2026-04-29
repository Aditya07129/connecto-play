const http = require('http');
const { Server } = require('socket.io');
const app = require('./app');
const config = require('./config/env');
const { redis, isConnected } = require('./config/redis');
const setupSocket = require('./socket');
const logger = require('./utils/logger');

const server = http.createServer(app);

// Socket.IO
const io = new Server(server, {
  cors: {
    origin: config.cors.origin.split(','),
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

setupSocket(io);

// Make io available to routes
app.set('io', io);

// Start server
async function start() {
  // Try Redis but don't block if unavailable
  try {
    await redis.connect();
    logger.info('Redis connected');
  } catch (err) {
    logger.warn('Redis not available — running without cache/pub-sub. This is fine for development.');
  }

  server.listen(config.port, '0.0.0.0', () => {
    logger.info(`🚀 PlayConnect API running on port ${config.port}`);
    logger.info(`📡 Socket.IO ready`);
    logger.info(`🌍 Environment: ${config.nodeEnv}`);
    logger.info(`💾 Redis: ${isConnected() ? 'connected' : 'offline (cache-less mode)'}`);
  });
}

start();

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('SIGTERM received, shutting down...');
  server.close();
  try { await redis.quit(); } catch (_) {}
  process.exit(0);
});

process.on('unhandledRejection', (err) => {
  logger.error('Unhandled rejection:', err);
});
