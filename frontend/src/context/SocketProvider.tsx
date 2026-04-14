"use client";

import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useMatchStore } from '../hooks/useMatchStore';

interface SocketContextData {
  socket: Socket | null;
  isConnected: boolean;
  joinQueue: () => void;
  leaveQueue: () => void;
  mockMatchFound: () => void; // Used as a fallback MVP toggle
}

const SocketContext = createContext<SocketContextData>({} as SocketContextData);

export const SocketProvider = ({ children }: { children: React.ReactNode }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const matchStore = useMatchStore();

  useEffect(() => {
    // We mock the token logic. In production, this pulls from localStorage/JWT.
    const token = 'mock_jwt_token_for_user_123';
    
    // Fallback URL if env lacks it. Usually 'http://localhost:4000'
    const socketInstance = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:4000', {
      auth: { token },
      autoConnect: true 
    });

    socketInstance.on('connect', () => {
      console.log('Socket Connected:', socketInstance.id);
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => setIsConnected(false));

    // Match Engine Events
    socketInstance.on('match_found', (data: { matchId: string, opponentId: string, problemId: string, start_time: number }) => {
      console.log('Match Found!', data);
      matchStore.setMatchFound(data.matchId, data.opponentId, data.start_time);
    });

    socketInstance.on('opponent_progress', (data: { progress: number }) => {
      matchStore.updateOpponentProgress(data.progress);
    });

    socketInstance.on('match_end', (data: { result: 'WIN'|'LOSS'|'DRAW' }) => {
      matchStore.setMatchEnd(data.result);
    });

    socketInstance.on('execution_result', (data: any) => {
      // Temporary MVP logging. We bind to Zustand to display this natively.
      console.log('Execution Validated:', data);
      matchStore.setLastExecutionResult(data);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const joinQueue = () => {
    matchStore.setQueueing();
    socket?.emit('join_queue', { userId: 'a0000000-0000-0000-0000-000000000001', rating: 1500 });
  };

  const leaveQueue = () => {
    matchStore.reset();
    socket?.emit('leave_queue', { userId: 'a0000000-0000-0000-0000-000000000001' });
  };

  // Mock function if backend is unavailable for testing locally
  const mockMatchFound = () => {
    matchStore.setQueueing();
    setTimeout(() => {
      matchStore.setMatchFound('mock_match_123', 'grandmaster_flash', Date.now());
    }, 2000);
  };

  return (
    <SocketContext.Provider value={{ socket, isConnected, joinQueue, leaveQueue, mockMatchFound }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
