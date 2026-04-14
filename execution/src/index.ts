import { Worker } from 'bullmq';
import Redis from 'ioredis';
import pino from 'pino';
import dotenv from 'dotenv';
import { executeCode } from './sandbox';

dotenv.config({ path: '../../.env' }); // Reaches up to the centralized root .env

const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: { colorize: true }
  }
});

const redisConnection = new Redis({
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
  maxRetriesPerRequest: null,
});

logger.info('Execution Sandbox Worker initializing...');

const worker = new Worker('execution_jobs', async (job) => {
  const { matchId, userId, code, language, isRunCode } = job.data;
  
  logger.info(`Received execution task for Match [${matchId}], User [${userId}], Lang: ${language}, RunMode: ${!!isRunCode}`);
  
  try {
    const result = await executeCode(code, language, isRunCode);
    
    logger.info(`Execution Result: ${JSON.stringify(result)}`);

    // POST the payload bridging through the shared secret
    try {
      const bridgeUrl = process.env.API_INTERNAL_BRIDGE_URL || 'http://localhost:4000/api/v1/internal/result';
      await fetch(bridgeUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-internal-secret': process.env.INTERNAL_SECRET || 'coderoyalemvp_internal_bridge_secret'
        },
        body: JSON.stringify({
          matchId,
          userId,
          is_run_code: isRunCode || false,
          ...result
        })
      });
      logger.info('Successfully vaulted payload back across internal REST bridge!');
    } catch (fetchErr) {
      logger.warn('Failed to bridge webhook back to API Gateway:', fetchErr);
    }

    return result;
  } catch (err: any) {
    logger.error('Failed to execute sandbox', err);
    throw err;
  }
}, { 
  connection: redisConnection,
  concurrency: parseInt(process.env.WORKER_CONCURRENCY || '5')
});

worker.on('completed', (job) => {
  logger.info(`Job ${job.id} completed securely.`);
});

worker.on('failed', (job, err) => {
  logger.error(`Job ${job?.id} failed with error: ${err.message}`);
});
