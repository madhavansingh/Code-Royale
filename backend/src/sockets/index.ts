import { Server, Socket } from 'socket.io';
import { createAdapter } from '@socket.io/redis-adapter';
import { pubClient, subClient } from '../utils/redis';
import { setupMatchHandlers } from './matchHandlers';
import pino from 'pino';
import jwt from 'jsonwebtoken';

const logger = pino();

export function setupSockets(io: Server) {
  // Use Redis adapter so multiple node instances can scale WebSocket messages
  io.adapter(createAdapter(pubClient, subClient));

  // Authentication Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication Error: Missing Token'));

    // MVP Fallback Bypass
    if (token === 'mock_jwt_token_for_user_123') {
       socket.data.userId = 'a0000000-0000-0000-0000-000000000001';
       return next();
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'super_secret_jwt_key_coderoyale_mvp') as any;
      socket.data.userId = decoded.userId;
      next();
    } catch (e) {
      next(new Error('Authentication Error: Invalid Token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    logger.info(`Socket connected: ${socket.id} (User: ${socket.data.userId})`);

    // Subscribing the user to their own personal room for direct Server-To-Client routing
    socket.join(socket.data.userId);

    // Boot handlers
    setupMatchHandlers(io, socket);

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
      // Fallback: If they were in queue, remove them from redis queue
      // In advanced system: check if they are in an active match, flag as "DISCONNECTED" 
      // but retain state for reconnection hydration.
    });
  });
}
