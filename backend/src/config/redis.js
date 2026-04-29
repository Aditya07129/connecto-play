const Redis = require('ioredis');
const config = require('./env');
const logger = require('../utils/logger');

let redis;
let connected = false;

try {
  redis = new Redis(config.redis.url, {
    maxRetriesPerRequest: 1,
    retryStrategy: (times) => {
      if (times > 2) return null; // Stop retrying after 2 attempts
      return Math.min(times * 200, 1000);
    },
    lazyConnect: true,
    connectTimeout: 3000,
    enableOfflineQueue: false,
  });

  redis.on('connect', () => { connected = true; logger.info('Redis connected'); });
  redis.on('error', (err) => { connected = false; });
  redis.on('close', () => { connected = false; });
} catch (err) {
  logger.warn('Redis not available, running in cache-less mode');
}

const isConnected = () => connected && redis?.status === 'ready';

// Helper: distributed lock (falls back to always-true if no Redis)
const acquireLock = async (key, ttlSeconds = 30) => {
  if (!isConnected()) return true; // Allow operation without Redis
  try {
    const lockKey = `lock:${key}`;
    const result = await redis.set(lockKey, '1', 'EX', ttlSeconds, 'NX');
    return result === 'OK';
  } catch (err) {
    logger.warn('Redis lock failed, allowing operation:', err.message);
    return true;
  }
};

const releaseLock = async (key) => {
  if (!isConnected()) return;
  try {
    const lockKey = `lock:${key}`;
    await redis.del(lockKey);
  } catch (err) {
    logger.warn('Redis unlock failed:', err.message);
  }
};

// Helper: cached query (falls back to direct query if no Redis)
const cachedQuery = async (key, ttlSeconds, queryFn) => {
  if (!isConnected()) return queryFn();
  try {
    const cached = await redis.get(key);
    if (cached) {
      return JSON.parse(cached);
    }
    const result = await queryFn();
    await redis.setex(key, ttlSeconds, JSON.stringify(result));
    return result;
  } catch (err) {
    logger.warn('Redis cache miss, querying directly:', err.message);
    return queryFn();
  }
};

const invalidateCache = async (pattern) => {
  if (!isConnected()) return;
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  } catch (err) {
    logger.warn('Redis invalidation failed:', err.message);
  }
};

module.exports = {
  redis,
  acquireLock,
  releaseLock,
  cachedQuery,
  invalidateCache,
  isConnected,
};
