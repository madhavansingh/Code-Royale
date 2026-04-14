import { create } from 'zustand';

type MatchState = 'IDLE' | 'QUEUEING' | 'COUNTDOWN' | 'BATTLE' | 'FINISHED';

interface CodeRoyaleState {
  matchState: MatchState;
  matchId: string | null;
  opponentId: string | null;
  opponentProgress: number; // Percentage of test cases passed
  matchStartTime: number | null; // Epoch timestamp representing precise server initiation
  myCode: string;
  myLanguage: string;
  result: 'WIN' | 'LOSS' | 'DRAW' | null;
  lastExecutionResult: any | null; // execution payload from sandbox
  winStreak: number;

  // Actions
  setQueueing: () => void;
  setMatchFound: (matchId: string, opponentId: string, startTime: number) => void;
  startBattle: () => void;
  updateOpponentProgress: (progress: number) => void;
  setMyCode: (code: string) => void;
  setLanguage: (lang: string) => void;
  setMatchEnd: (result: 'WIN' | 'LOSS' | 'DRAW') => void;
  setLastExecutionResult: (result: any) => void;
  incrementWinStreak: () => void;
  resetWinStreak: () => void;
  reset: () => void;
}

export const useMatchStore = create<CodeRoyaleState>((set) => ({
  matchState: 'IDLE',
  matchId: null,
  opponentId: null,
  opponentProgress: 0,
  matchStartTime: null,
  myCode: '// Write your solution here\n',
  myLanguage: 'javascript',
  result: null,
  lastExecutionResult: null,
  winStreak: 0,

  setQueueing: () => set({ matchState: 'QUEUEING' }),
  setMatchFound: (matchId, opponentId, startTime) => set({ 
    matchState: 'COUNTDOWN', 
    matchId, 
    opponentId,
    matchStartTime: startTime,
    opponentProgress: 0,
    result: null,
    lastExecutionResult: null
  }),
  startBattle: () => set({ matchState: 'BATTLE' }),
  updateOpponentProgress: (progress) => set({ opponentProgress: progress }),
  setMyCode: (code) => set({ myCode: code }),
  setLanguage: (lang) => set({ myLanguage: lang }),
  setMatchEnd: (result) => set({ matchState: 'FINISHED', result }),
  setLastExecutionResult: (result) => set({ lastExecutionResult: result }),
  incrementWinStreak: () => set((state) => ({ winStreak: state.winStreak + 1 })),
  resetWinStreak: () => set({ winStreak: 0 }),
  reset: () => set({
    matchState: 'IDLE',
    matchId: null,
    opponentId: null,
    opponentProgress: 0,
    matchStartTime: null,
    result: null,
    lastExecutionResult: null,
    myCode: '// Write your solution here\n'
  })
}));
