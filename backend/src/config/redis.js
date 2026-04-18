const Redis = require('ioredis');
const logger = require('../utils/logger');

let client;

function getRedisClient() {
  if (!client) {
    client = new Redis(process.env.REDIS_URL || 'redis://localhost:6379', {
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => Math.min(times * 50, 2000),
      lazyConnect: true,
    });
    client.on('error', (err) => logger.error('Redis error:', err));
    client.on('connect', () => logger.info('✅ Redis connected'));
  }
  return client;
}

async function connectRedis() {
  const redis = getRedisClient();
  try {
    await redis.connect();
  } catch (err) {
    logger.warn('Redis unavailable, continuing without cache:', err.message);
  }
}

async function getCache(key) {
  try {
    const redis = getRedisClient();
    const val = await redis.get(key);
    return val ? JSON.parse(val) : null;
  } catch {
    return null;
  }
}

async function setCache(key, value, ttlSeconds = 300) {
  try {
    const redis = getRedisClient();
    await redis.setex(key, ttlSeconds, JSON.stringify(value));
  } catch {
    // Cache failure is non-fatal
  }
}

module.exports = { connectRedis, getCache, setCache, getRedisClient };
