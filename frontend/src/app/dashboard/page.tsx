"use client";

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSocket } from '../../context/SocketProvider';
import { useMatchStore } from '../../hooks/useMatchStore';
import { Swords, Loader2, Terminal, User, Trophy, Activity } from 'lucide-react';

export default function Dashboard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isConnected, joinQueue, leaveQueue, mockMatchFound } = useSocket();
  const { matchState } = useMatchStore();

  useEffect(() => {
    // Automatically transition to the Battle Screen once the Global Context detects a match
    if (matchState === 'BATTLE' || matchState === 'COUNTDOWN') {
      router.push('/battle');
    }
  }, [matchState, router]);

  useEffect(() => {
     // Handle instant rematch loop routing safely natively bridging the URL tracking 
     if (searchParams.get('rematch') === 'true' && isConnected && matchState === 'IDLE') {
        const url = new URL(window.location.href);
        url.searchParams.delete('rematch');
        window.history.replaceState({}, '', url);
        joinQueue();
     }
  }, [searchParams, isConnected, matchState, joinQueue]);

  return (
    <div className="min-h-screen bg-void text-textMain flex flex-col font-sans overflow-hidden">
      
      {/* Top Navbar */}
      <header className="h-20 w-full flex items-center justify-between px-8 md:px-16 border-b border-surfaceHover bg-surface/50">
        <div className="flex items-center gap-3">
          <Terminal className="text-primary w-6 h-6" />
          <span className="font-bold text-lg tracking-widest uppercase hidden md:inline-block">Code <span className="text-primary">Royale</span></span>
        </div>
        
        {/* Profile Stats */}
        <div className="flex items-center gap-6">
          <div className="hidden sm:flex items-center gap-4 text-sm font-mono mr-6">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-success" />
              <span className="text-textMuted">WINS</span>
              <span className="font-bold text-success">142</span>
            </div>
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span className="text-textMuted">RATING</span>
              <span className="font-bold text-textMain">1850</span>
            </div>
          </div>
          
          <div className="flex items-center gap-3 px-4 py-2 border border-white/10 rounded-full hover:border-primary/50 transition-colors cursor-pointer bg-surface/50">
            <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="w-4 h-4 text-primary" />
            </div>
            <span className="font-bold font-mono text-sm tracking-wide">GRANDMASTER</span>
          </div>
        </div>
      </header>

      {/* Main Center Action Area */}
      <main className="flex-1 flex flex-col items-center justify-center p-8 relative">
        
        {/* Abstract Background Design Elements */}
        <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
           <div className="w-[800px] h-[800px] bg-primary/5 rounded-full blur-3xl mix-blend-screen -translate-y-1/4"></div>
        </div>

        <div className="z-10 text-center flex flex-col items-center space-y-12">
          
          <div className="flex flex-col items-center gap-4">
            <div className={`px-4 py-1.5 rounded-full border text-xs font-mono tracking-widest uppercase transition-all duration-500 ${isConnected ? 'bg-success/5 border-success/20 text-success' : 'bg-danger/5 border-danger/20 text-danger'}`}>
              <span className="inline-block w-2 h-2 rounded-full mr-2" style={{ backgroundColor: isConnected ? '#39FF14' : '#FF2E63' }}></span>
              Server: {isConnected ? 'Connected' : 'Offline'}
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white mb-2">Select Game Mode</h1>
            <p className="text-textMuted max-w-lg mx-auto">Ranked matches affect your global rating. The matchmaking engine will pair you against developers of similar skill rank or an AI Bot.</p>
          </div>

          <div className="w-full max-w-md bg-surface border border-white/5 p-8 rounded-2xl shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            {matchState === 'IDLE' && (
              <div className="flex flex-col items-center gap-8 animate-fade-in">
                <button 
                  onClick={joinQueue}
                  disabled={!isConnected}
                  className={`group relative flex flex-col items-center justify-center gap-4 w-full aspect-square max-w-[240px] rounded-full border-2 transition-all duration-300 ${
                    isConnected 
                      ? 'border-primary/50 bg-primary/5 hover:bg-primary/10 hover:border-primary shadow-[0_0_30px_rgba(0,240,255,0.1)] hover:shadow-[0_0_60px_rgba(0,240,255,0.4)]'
                      : 'border-white/10 bg-surface text-textMuted cursor-not-allowed'
                  }`}
                >
                  <Swords size={48} className={`transition-transform duration-500 ${isConnected ? 'text-primary group-hover:scale-110' : 'text-textMuted'}`} />
                  <span className="text-xl font-bold tracking-[0.2em] uppercase">Play Now</span>
                </button>
                <div className="text-xs font-mono text-textMuted bg-void px-4 py-2 rounded-full border border-white/5">
                  Estimated Match Time: <span className="text-primary">0:14</span>
                </div>
              </div>
            )}

            {matchState === 'QUEUEING' && (
              <div className="flex flex-col items-center gap-8 animate-fade-in">
                <div className="relative w-48 h-48 flex items-center justify-center">
                  <div className="absolute inset-0 border-2 border-primary rounded-full animate-ping opacity-20"></div>
                  <div className="absolute inset-4 border border-primary/50 rounded-full animate-pulse-glow"></div>
                  <div className="z-10 bg-surface p-6 rounded-full border border-primary text-primary">
                    <Loader2 size={40} className="animate-spin" />
                  </div>
                </div>
                <div className="text-center">
                  <h2 className="text-xl font-bold tracking-widest uppercase mb-2">Searching...</h2>
                  <p className="text-sm text-textMuted font-mono">Finding a worthy opponent</p>
                </div>
                <button 
                  onClick={leaveQueue}
                  className="mt-2 text-sm text-textMuted hover:text-accent tracking-wider uppercase transition-colors"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
          
        </div>
      </main>
    </div>
  );
}
