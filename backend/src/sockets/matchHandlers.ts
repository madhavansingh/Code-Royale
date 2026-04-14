import { Server, Socket } from 'socket.io';
import { MatchmakingService } from '../services/matchmaking';
import pino from 'pino';

const logger = pino();

export function setupMatchHandlers(io: Server, socket: Socket) {
  
  socket.on('join_queue', async (payload: { userId: string, rating: number }) => {
    try {
      logger.info(`User ${payload.userId} joining queue with rating ${payload.rating}`);
      await MatchmakingService.joinQueue(payload.userId, payload.rating);
      socket.join('queue'); // Optional room to broadcast general queue size
      
      // Attempt a match immediately (in a robust system, an independent worker loops this)
      const matchedPlayers = await MatchmakingService.attemptMatch(payload.userId, payload.rating);
      const problemId = 'a1b2c3d4-0000-0000-0000-000000000000'; // MVP mocking standard problem ID
      
      if (matchedPlayers) {
        const matchId = await MatchmakingService.createMatch(matchedPlayers[0], matchedPlayers[1], problemId);
        
        // Broadcast to both players
        io.to(matchedPlayers[0]).to(matchedPlayers[1]).emit('match_found', {
          matchId,
          opponentId: matchedPlayers[0] === payload.userId ? matchedPlayers[1] : matchedPlayers[0],
          problemId,
          start_time: Date.now()
        });

        setTimeout(() => io.to(matchId).emit('match_timeout', { matchId }), 15 * 60 * 1000);
      } else {
        // AI BOT FALLBACK (MVP Flow mapping)
        logger.info(`No immediate opponents found for ${payload.userId}. Spawning training BOT wrapper in 3s...`);
        setTimeout(async () => {
          // Verify user hasn't left the queue during the 3 seconds...
          const stillInQueue = await MatchmakingService.isUserInQueue(payload.userId);
          if (!stillInQueue) return;

          // Remove user and hook logic against "AI_Opponent"
          await MatchmakingService.leaveQueue(payload.userId);
          const botId = 'b0000000-0000-0000-0000-000000000002'; // BetaTest fallback UUID
          const matchId = await MatchmakingService.createMatch(payload.userId, botId, problemId);

          io.to(payload.userId).emit('match_found', {
            matchId,
            opponentId: botId,
            problemId,
            start_time: Date.now()
          });

          // Simulate Bot coding speeds and partial submissions!
          const botSimTimeline = [
            { time: 10000, progress: 20 },
            { time: 25000, progress: 50 },
            { time: 45000, progress: 85 }
          ];

          botSimTimeline.forEach((step) => {
            setTimeout(() => {
              io.to(payload.userId).emit('opponent_progress', { userId: botId, progress: step.progress });
            }, step.time);
          });

          // Terminate the user definitively at 60s forcing a WIN for the BOT (unless user finishes first and API evaluates redis matchLocks mapping exact wins!)
          setTimeout(async () => {
             // Send mock post exactly bridging webhook logic assuring idempotent lock captures Bot wins
             try {
                const fetch = require('node-fetch'); // In an exact environment use HTTP or internal hooks natively. 
                // Alternatively, just inject a manual Match Lock directly inside the database avoiding external pings for the internal runtime.
                const lockKey = `match:finished:${matchId}`;
                const { redisClient } = require('../utils/redis');
                const acquiredLock = await redisClient.setnx(lockKey, botId);

                if (acquiredLock === 1) {
                  logger.info(`BOT ${botId} finished algorithms routing victory sequence on Match ${matchId}`);
                  io.to(payload.userId).emit('match_end', { result: 'LOSS', winner: botId });
                  io.to(payload.userId).emit('opponent_progress', { userId: botId, progress: 100 });
                }
             } catch(err) {}

          }, 60000);

        }, 3000);
      }
    } catch (e) {
      logger.error('Error in join_queue', e);
      socket.emit('error', { message: 'Failed to join queue' });
    }
  });

  socket.on('leave_queue', async (payload: { userId: string }) => {
    logger.info(`User ${payload.userId} left queue`);
    await MatchmakingService.leaveQueue(payload.userId);
  });

  socket.on('submit_code', async (payload: { matchId: string, userId: string, code: string, language: string, isRunCode?: boolean }, callback) => {
    // Acknowledge receipt to client immediately
    if (callback) callback({ status: 'ACK', message: 'Code received, dispatching to sandbox execution cluster.' });

    // Enqueue to BullMQ for the Docker Execution worker 
    await MatchmakingService.submitSolution(payload.matchId, payload.userId, payload.code, payload.language, payload.isRunCode || false);
  });

}
