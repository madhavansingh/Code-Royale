import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import pino from 'pino';

// Internal modules (to be implemented)
import { setupSockets } from './sockets';
// import apiRoutes from './routes';

dotenv.config({ path: '../.env' });

const logger = pino({
  transport: {
    target: 'pino-pretty',
    options: { colorize: true }
  }
});

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());

// app.use('/api/v1', apiRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Code Royale MVP API is running' });
});

const { redisClient } = require('./utils/redis');

// Worker REST Bridge Endpoint
app.post('/api/v1/internal/result', async (req, res) => {
  const secret = req.headers['x-internal-secret'];
  if (secret !== (process.env.INTERNAL_SECRET || 'coderoyalemvp_internal_bridge_secret')) {
    logger.warn('Unauthorized attempt crossing Internal Webhook Bridge');
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const { matchId, userId, success, passed_cases, total_cases, output, runtime_ms, error, timeout, memory_exhausted, is_run_code, test_details } = req.body;
  logger.info(`Received Internal Sandbox Payload bounds: Match-[${matchId}] User-[${userId}] RunMode-[${is_run_code}]`);

  // Explicitly notify the actual submitter what their runtime output/failures were immediately regardless of mode
  io.to(userId).emit('execution_result', {
     success: success,
     is_run_code,
     test_details: test_details || [],
     output,
     error: error || null,
     passed_cases: passed_cases || 0,
     total_cases: total_cases || 2
  });

  // Only route idempotency locks and opponent pings if this is a literal full submission!
  if (!is_run_code) {
    if (success) {
      // Idempotency execution map - First query to lock `match:finished:<id>` wins the match
      const lockKey = `match:finished:${matchId}`;
      const acquiredLock = await redisClient.setnx(lockKey, userId);

      if (acquiredLock === 1) {
        logger.info(`Idempotency Lock Acquired: User ${userId} won Match ${matchId} correctly!`);
        // Update DB to store winner eventually
        io.to(userId).emit('match_end', { result: 'WIN', winner: userId });
        
        // Let's also sync 100% progress so the opponent sees the completion
        io.to(matchId).emit('opponent_progress', { userId, progress: 100 });
      } else {
        logger.info(`Match ${matchId} was already locked by another successful submission. Skipping...`);
      }
    } else {
      // Notify the opponent of failure percentages natively
      const cases = passed_cases || 0;
      const totals = total_cases || 2;
      const percentage = Math.round((cases / totals) * 100);
      logger.info(`Validating partial code -> User ${userId} attained ${percentage}% completion`);
      io.to(matchId).emit('opponent_progress', { userId, progress: percentage });
    }
  }

  res.json({ status: 'ACK' });
});

// State Recovery API Endpoint
app.get('/api/v1/active-match/:userId', async (req, res) => {
  const { userId } = req.params;
  // Naive MVP recovery: scan redis for match instances
  // For production, store active match id linearly linked to a User in DB/Redis.
  res.json({ matchId: null, state: 'IDLE' });
});

setupSockets(io);

const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  logger.info(`Code Royale Backend spinning up on port ${PORT}`);
});
