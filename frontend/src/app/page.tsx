"use client";

import { useRouter } from 'next/navigation';
import { Terminal, Zap, Trophy, ArrowRight, Code2 } from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-void text-textMain flex flex-col font-sans">
      {/* Navbar Container */}
      <nav className="w-full h-20 flex items-center justify-between px-8 md:px-16 border-b border-surfaceHover bg-void/80 backdrop-blur-lg fixed top-0 z-50">
        <div className="flex items-center gap-3">
          <Terminal className="text-primary w-8 h-8" />
          <span className="font-bold text-xl tracking-widest uppercase">Code <span className="text-primary">Royale</span></span>
        </div>
        <button 
          onClick={() => router.push('/dashboard')}
          className="text-sm font-bold uppercase tracking-wider text-textMain hover:text-primary transition-colors"
        >
          Sign In
        </button>
      </nav>

      <main className="flex-1 w-full pt-32 pb-24">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-8 flex flex-col items-center text-center mt-12 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-primary/30 bg-primary/5 text-primary text-xs font-mono mb-8 uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse"></span>
            Live Beta Available
          </div>
          <h1 className="text-6xl md:text-8xl font-bold tracking-tight mb-6 leading-tight">
            Where Coding Meets <br/>
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Competition</span>
          </h1>
          <p className="text-lg md:text-xl text-textMuted max-w-2xl mb-12 leading-relaxed">
            Battle head-to-head in real-time algorithm challenges. Climb the global leaderboard, improve your logic, and prove you are the fastest developer in the arena.
          </p>
          <button 
            onClick={() => router.push('/dashboard')}
            className="neon-button text-lg px-12 py-5 rounded group"
          >
            Start Battle 
            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </section>

        {/* Abstract Battle Preview */}
        <section className="max-w-5xl mx-auto px-8 mt-32 animate-slide-up">
          <div className="w-full aspect-[16/9] rounded-xl border border-white/10 bg-surface/50 overflow-hidden flex flex-col shadow-[0_0_50px_rgba(0,0,0,0.5)]">
            <div className="h-10 border-b border-white/10 bg-surface flex items-center px-4 gap-2">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-accent/60"></div>
                <div className="w-3 h-3 rounded-full bg-yellow-500/60"></div>
                <div className="w-3 h-3 rounded-full bg-success/60"></div>
              </div>
              <div className="mx-auto flex gap-6 text-xs font-mono text-textMuted">
                 <span>player_one</span>
                 <span className="text-accent font-bold animate-pulse">14:59</span>
                 <span>Bot_Alpha_77</span>
              </div>
            </div>
            <div className="flex-1 flex">
              <div className="flex-1 border-r border-white/10 p-6 font-mono text-sm text-primary/80">
                <div className="opacity-50">1</div> <span className="text-accent">function</span> solve(nums, target) {'{'}
                <br/>
                <div className="opacity-50">2</div> &nbsp;&nbsp;const map = new <span className="text-primary">Map</span>();
                <br/>
                <div className="opacity-50">3</div> &nbsp;&nbsp;for (let i = 0; i {'<'} nums.length; i++) {'{'}
                <br/>
                <div className="opacity-50">4</div> &nbsp;&nbsp;&nbsp;&nbsp;const complement = target - nums[i];
                <br/>
                <div className="opacity-50 text-success animate-pulse">_</div>
              </div>
              <div className="w-1/3 p-6 flex flex-col justify-end">
                 <div className="text-xs font-mono text-textMuted mb-2 uppercase tracking-widest">Enemy Progress</div>
                 <div className="w-full h-4 rounded bg-void overflow-hidden">
                   <div className="h-full bg-accent transition-all duration-1000 w-1/2"></div>
                 </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section className="max-w-7xl mx-auto px-8 mt-32 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 border border-white/5 bg-surfaceHover rounded-lg hover:border-primary/50 transition-colors group">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-6 text-primary group-hover:scale-110 transition-transform">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3">Real-Time Battles</h3>
            <p className="text-textMuted leading-relaxed">No asynchronous waiting. Face off live against human opponents or AI bots in high-stakes problem solving matches.</p>
          </div>
          <div className="p-8 border border-white/5 bg-surfaceHover rounded-lg hover:border-accent/50 transition-colors group">
            <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mb-6 text-accent group-hover:scale-110 transition-transform">
              <Code2 className="w-6 h-6 text-accent" />
            </div>
            <h3 className="text-xl font-bold mb-3">Live Opponent Tracking</h3>
            <p className="text-textMuted leading-relaxed">Feel the heat with real-time progress bars scaling dynamically across exact test case executions.</p>
          </div>
          <div className="p-8 border border-white/5 bg-surfaceHover rounded-lg hover:border-success/50 transition-colors group">
            <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mb-6 text-success group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6 text-success" />
            </div>
            <h3 className="text-xl font-bold mb-3">Competitive Ranking</h3>
            <p className="text-textMuted leading-relaxed">Start as a Novice, climb up to Grandmaster. Ranked matches automatically scale difficulty based on your historic Elo.</p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full py-8 border-t border-white/5 text-center text-sm text-textMuted font-mono">
        &copy; {new Date().getFullYear()} Code Royale. All rights reserved.
      </footer>
    </div>
  );
}
