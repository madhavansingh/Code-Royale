import { Redis } from 'ioredis';
import pino from 'pino';

const logger = pino();

const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

// Main Redis client for general queries and BullMQ
export const redisClient = new Redis(redisConfig);

// Dedicated Redis clients for Socket.io PubSub adapter
export const pubClient = new Redis(redisConfig);
export const subClient = pubClient.duplicate();

redisClient.on('connect', () => logger.info('Redis connected'));
redisClient.on('error', (err) => logger.error('Redis connection error', err));
