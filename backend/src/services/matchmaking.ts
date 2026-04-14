import { redisClient } from '../utils/redis';
import { prisma } from '../utils/db';
import { Queue } from 'bullmq';

const QUEUE_KEY = 'matchmaking_queue';
const MATCH_EXECUTION_QUEUE = new Queue('execution_jobs', { connection: redisClient });

export class MatchmakingService {
  /**
   * Adds a user to the matchmaking queue using their Elo rating as the score.
   */
  static async joinQueue(userId: string, rating: number): Promise<void> {
    await redisClient.zadd(QUEUE_KEY, rating, userId);
  }

  /**
   * Removes a user from the matchmaking queue.
   */
  static async leaveQueue(userId: string): Promise<void> {
    await redisClient.zrem(QUEUE_KEY, userId);
  }

  /**
   * Checks if user hasn't dropped the queue actively.
   */
  static async isUserInQueue(userId: string): Promise<boolean> {
    const score = await redisClient.zscore(QUEUE_KEY, userId);
    return score !== null;
  }

  /**
   * Run matching logic. In a real system, you'd want a cron/worker 
   * polling this. For MVP, we can trigger it eagerly.
   * Finds two users within a +/- 100 Elo range.
   */
  static async attemptMatch(userId: string, rating: number): Promise<string[] | null> {
    // Find users within +/- 150 rating
    const minRating = rating - 150;
    const maxRating = rating + 150;

    const potentialOpponents = await redisClient.zrangebyscore(
      QUEUE_KEY,
      minRating,
      maxRating,
      'LIMIT', 0, 5
    );

    const opponentId = potentialOpponents.find((id) => id !== userId);

    if (opponentId) {
      // Transactionally remove both to prevent race conditions
      const multi = redisClient.multi();
      multi.zrem(QUEUE_KEY, userId);
      multi.zrem(QUEUE_KEY, opponentId);
      const results = await multi.exec();

      if (results && results[0][1] === 1 && results[1][1] === 1) {
        return [userId, opponentId];
      } else {
        // Rollback mitigation if one was removed by another process
        if (results && results[0][1] === 1) await this.joinQueue(userId, rating);
        if (results && results[1][1] === 1) await this.joinQueue(opponentId, parseInt(await redisClient.zscore(QUEUE_KEY, opponentId) || '1200'));
      }
    }
    return null;
  }

  /**
   * Initializes a formal match after matchmaking succeeds.
   */
  static async createMatch(player1Id: string, player2Id: string, problemId: string): Promise<string> {
    const match = await prisma.match.create({
      data: {
        player1_id: player1Id,
        player2_id: player2Id,
        problem_id: problemId,
        start_time: new Date(),
        status: 'ACTIVE'
      }
    });

    // Store match state in Redis for blindingly fast Real-Time state resolution
    await redisClient.hset(`match:${match.id}`, {
      player1_id: player1Id,
      player2_id: player2Id,
      status: 'ACTIVE',
      start_time: Date.now().toString()
    });

    return match.id;
  }

  /**
   * Submits code to BullMQ for the Sandbox Execution Worker
   */
  static async submitSolution(matchId: string, userId: string, code: string, language: string, isRunCode: boolean = false) {
    await MATCH_EXECUTION_QUEUE.add('code_execution', {
      matchId,
      userId,
      code,
      language,
      isRunCode
    });
  }
}
