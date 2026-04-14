"use client";

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSocket } from '../../context/SocketProvider';
import { useMatchStore } from '../../hooks/useMatchStore';
import Editor from '@monaco-editor/react';
import { Play, Send, Zap, ChevronLeft, TerminalSquare, AlertCircle, CheckCircle2, Flame, RotateCcw } from 'lucide-react';

const playTone = (freq: number, type: OscillatorType, duration: number, vol: number = 0.1) => {
   try {
     const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
     const oscillator = audioCtx.createOscillator();
     const gainNode = audioCtx.createGain();
     oscillator.type = type;
     oscillator.frequency.setValueAtTime(freq, audioCtx.currentTime);
     gainNode.gain.setValueAtTime(vol, audioCtx.currentTime);
     gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
     oscillator.connect(gainNode);
     gainNode.connect(audioCtx.destination);
     oscillator.start();
     oscillator.stop(audioCtx.currentTime + duration);
   } catch(e) {}
};

export default function BattleScreen() {
  const router = useRouter();
  const { socket, isConnected } = useSocket();
  const { 
    matchState, 
    opponentId, 
    myCode, 
    myLanguage, 
    setMyCode, 
    setLanguage, 
    opponentProgress,
    lastExecutionResult,
    winStreak,
    startBattle,
    incrementWinStreak,
    resetWinStreak,
    reset
  } = useMatchStore();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [timeLeftStr, setTimeLeftStr] = useState("15:00");
  const [isPanic, setIsPanic] = useState(false);
  const [countdown, setCountdown] = useState(3);
  const [showOpponentPopup, setShowOpponentPopup] = useState(false);
  
  const lastTickRef = useRef(0);
  const prevOpponentProgress = useRef(0);
  const resultHandledRef = useRef(false);

  const matchStartTime = useMatchStore(state => state.matchStartTime);

  // COUNTDOWN Overlays
  useEffect(() => {
    if (matchState === 'COUNTDOWN') {
       resultHandledRef.current = false; // Reset lock
       const int = setInterval(() => {
          setCountdown((prev) => {
             if (prev > 1) {
                playTone(400, 'triangle', 0.1, 0.1);
                return prev - 1;
             }
             clearInterval(int);
             playTone(800, 'sine', 0.4, 0.2);
             startBattle();
             return 0;
          });
       }, 1000);
       return () => clearInterval(int);
    }
  }, [matchState, startBattle]);

  useEffect(() => {
    // Dynamic Server-Authoritative Timer Loop
    if (matchState === 'BATTLE' && matchStartTime) {
      const MATCH_DURATION_MS = 15 * 60 * 1000;
      
      const interval = setInterval(() => {
         const elapsed = Date.now() - matchStartTime;
         const remaining = Math.max(0, MATCH_DURATION_MS - elapsed);
         
         const minutes = Math.floor(remaining / 60000);
         const seconds = Math.floor((remaining % 60000) / 1000);
         setTimeLeftStr(`${minutes}:${seconds < 10 ? '0' : ''}${seconds}`);
         
         if (remaining <= 60000 && remaining > 0) {
            if (!isPanic) setIsPanic(true);
            const currentSec = Math.floor(remaining / 1000);
            if (currentSec !== lastTickRef.current) {
               playTone(200, 'square', 0.05, 0.05); // Sudden urgent ticking
               lastTickRef.current = currentSec;
            }
         }
         
         if (remaining <= 0) {
            clearInterval(interval);
         }
      }, 1000);
      
      return () => clearInterval(interval);
    }
  }, [matchState, matchStartTime, isPanic]);

  useEffect(() => {
    // Enemy Adrenaline Popup Tracker
    if (opponentProgress > prevOpponentProgress.current) {
       setShowOpponentPopup(true);
       playTone(150, 'sawtooth', 0.2, 0.1);
       setTimeout(() => setShowOpponentPopup(false), 2000);
    }
    prevOpponentProgress.current = opponentProgress;
  }, [opponentProgress]);

  useEffect(() => {
    // If user refreshes or isn't in a battle/countdown state, kick them back to the dashboard
    if (matchState !== 'BATTLE' && matchState !== 'FINISHED' && matchState !== 'COUNTDOWN') {
       router.replace('/dashboard');
    }
  }, [matchState, router]);

  // Safely release the submit loading lock off incoming results
  useEffect(() => {
     if (lastExecutionResult) {
        if (lastExecutionResult.is_run_code) {
           setIsRunning(false);
        } else {
           setIsSubmitting(false);
        }
     }
  }, [lastExecutionResult]);

  const handleRunCode = () => {
    if (isSubmitting || isRunning) return;
    setIsRunning(true);
    
    if (socket && isConnected) {
      socket.emit('submit_code', {
        matchId: useMatchStore.getState().matchId,
        userId: 'a0000000-0000-0000-0000-000000000001',
        code: myCode,
        language: myLanguage,
        isRunCode: true
      });
    } else {
      console.log("Mock Submit: Socket offline. Code execution unavailable.");
      setIsRunning(false);
    }
  };

  const handleSubmitCode = () => {
    if (isSubmitting || isRunning) return;
    setIsSubmitting(true);
    
    if (socket && isConnected) {
      socket.emit('submit_code', {
        matchId: useMatchStore.getState().matchId,
        userId: 'a0000000-0000-0000-0000-000000000001', // MVP user reference
        code: myCode,
        language: myLanguage
      });
      // The lock will be released by the useEffect watching lastExecutionResult
    } else {
      console.log("Mock Submit: Socket offline. Code execution unavailable.");
      setIsSubmitting(false);
    }
  };

  if (matchState === 'FINISHED') {
    const result = useMatchStore.getState().result;
    const isWin = result === 'WIN';
    
    // Process ratings and streaks natively strictly once
    if (!resultHandledRef.current) {
        resultHandledRef.current = true;
        if (isWin) {
            incrementWinStreak();
            playTone(600, 'sine', 0.1, 0.2);
            setTimeout(() => playTone(800, 'sine', 0.3, 0.2), 150);
        } else {
            resetWinStreak();
            playTone(200, 'sawtooth', 0.4, 0.2);
        }
    }

    const elapsedMs = matchStartTime ? (Date.now() - matchStartTime) : 0;
    const totalSeconds = Math.floor(elapsedMs / 1000);
    const winStrMins = Math.floor(totalSeconds / 60);
    const winStrSecs = totalSeconds % 60;
    
    return (
      <div className="min-h-screen flex items-center justify-center bg-void text-center p-8 animate-fade-in relative overflow-hidden">
        <div className={`absolute inset-0 pointer-events-none flex items-center justify-center opacity-20 transition-all duration-1000 ${isWin ? 'bg-success/5 scale-110' : 'bg-danger/5 scale-95'}`}>
           <div className={`w-[600px] h-[600px] rounded-full blur-3xl mix-blend-screen animate-pulse-glow ${isWin ? 'bg-success' : 'bg-danger'}`}></div>
        </div>
        
        <div className="z-10 bg-surface/80 backdrop-blur-xl border border-white/10 p-12 rounded-2xl shadow-2xl max-w-2xl w-full transform transition-all animate-slide-up">
          <h1 className={`text-6xl md:text-8xl font-bold tracking-tighter uppercase mb-2 ${isWin ? 'text-success drop-shadow-[0_0_20px_rgba(57,255,20,0.5)]' : 'text-danger drop-shadow-[0_0_20px_rgba(255,46,99,0.5)]'}`}>
            {isWin ? 'VICTORY' : 'DEFEAT'}
          </h1>
          
          {isWin && (
              <div className="flex items-center justify-center gap-2 mb-8 animate-fade-in">
                  <span className="text-success font-bold text-xl tracking-widest">+25 ELO</span>
                  <span className="text-xl">🔥</span>
              </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-10 w-full max-w-md mx-auto text-left">
              <div className="bg-void p-4 rounded border border-white/5 shadow-inner">
                  <span className="text-xs text-textMuted font-bold uppercase tracking-widest block mb-1">Time Taken</span>
                  <span className="font-mono text-xl text-textMain">{winStrMins}m {winStrSecs}s</span>
              </div>
              <div className="bg-void p-4 rounded border border-white/5 shadow-inner">
                  <span className="text-xs text-textMuted font-bold uppercase tracking-widest block mb-1">Win Streak</span>
                  <span className="font-mono text-xl text-accent flex items-center gap-2">{winStreak} <Flame size={18} /></span>
              </div>
          </div>

          <div className="flex items-center justify-center gap-4">
              <button 
                onClick={() => {
                   reset();
                   router.replace('/dashboard');
                }}
                className="flex items-center justify-center w-48 gap-2 px-6 py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-textMain rounded transition-all uppercase tracking-wider text-sm font-bold"
              >
                <ChevronLeft className="w-4 h-4" /> Dashboard
              </button>
              
              <button 
                onClick={() => {
                   // Instant queue mimic: Just redirecting to dashboard which inherently queues you if you hit play
                   reset();
                   router.replace('/dashboard?rematch=true');
                }}
                className="flex items-center justify-center w-48 gap-2 px-6 py-3 bg-primary/20 border border-primary/40 hover:bg-primary/30 text-primary rounded transition-all uppercase tracking-wider text-sm font-bold shadow-[0_0_15px_rgba(0,240,255,0.2)]"
              >
                <RotateCcw className="w-4 h-4" /> Play Again
              </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full flex flex-col bg-void overflow-hidden text-textMain font-sans relative">
      
      {/* 3.. 2.. 1.. COUNTDOWN OVERLAY */}
      {matchState === 'COUNTDOWN' && (
         <div className="absolute inset-0 z-50 flex items-center justify-center bg-void/90 backdrop-blur-sm">
            <h1 className="text-[15rem] font-bold text-primary animate-pulse-glow drop-shadow-[0_0_30px_rgba(0,240,255,0.8)]">
               {countdown > 0 ? countdown : 'FIGHT!'}
            </h1>
         </div>
      )}
      
      {/* Top Navbar Section */}
      <header className="h-16 flex-shrink-0 border-b border-surfaceHover flex items-center justify-between px-6 bg-surface shadow-md z-10">
        <div className="flex items-center gap-3">
          <Zap className="text-primary w-5 h-5" />
          <span className="font-bold text-sm tracking-widest uppercase hidden sm:block">Code <span className="text-primary">Royale</span> Arena</span>
        </div>
        
        {/* Server Authoritative Timer UI */}
        <div className={`flex flex-col items-center justify-center px-6 py-1 rounded border shadow-inner transition-all duration-300 ${isPanic ? 'bg-danger/10 border-danger/30' : 'bg-void border-white/5'}`}>
          <span className={`text-xl font-mono font-bold tracking-wider ${isPanic ? 'text-danger animate-pulse' : 'text-accent'}`}>{timeLeftStr}</span>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono uppercase tracking-widest">
           <span className="text-textMuted hidden sm:inline">VS</span>
           <span className="font-bold text-accent bg-accent/10 px-3 py-1 rounded border border-accent/20">
             {opponentId || 'Unknown_Player'}
           </span>
        </div>
      </header>

      {/* Main Split Screen */}
      <main className="flex-1 flex overflow-hidden">
        
        {/* Left Side: Problem Context */}
        <section className="w-1/3 flex flex-col border-r border-surfaceHover bg-void/50">
          <div className="flex-1 overflow-y-auto p-8 custom-scrollbar">
            <h2 className="text-3xl font-bold mb-4 tracking-tight">Two Sum</h2>
            
            <div className="flex gap-2 mb-8">
               <span className="text-xs font-bold text-green-400 bg-green-400/10 px-2 py-1 rounded border border-green-400/20">Easy</span>
               <span className="text-xs font-bold text-textMuted bg-surface px-2 py-1 rounded border border-white/5">Algorithms</span>
            </div>

            <p className="text-textMuted mb-6 leading-relaxed">
              Given an array of integers <code className="bg-surface px-1.5 py-0.5 rounded text-textMain border border-white/10">nums</code> and an integer <code className="bg-surface px-1.5 py-0.5 rounded text-textMain border border-white/10">target</code>, return indices of the two numbers such that they add up to target.
            </p>
            <p className="text-textMuted mb-8 leading-relaxed">
              You may assume that each input would have <strong>exactly one solution</strong>, and you may not use the same element twice.
            </p>

            <div className="bg-surface p-4 rounded-lg border border-white/5 font-mono text-sm mb-6 shadow-inner">
              <span className="text-textMuted">Input:</span> nums = [2,7,11,15], target = 9 <br/>
              <span className="text-textMuted">Output:</span> [0,1] <br/>
              <span className="text-textMuted mt-2 block text-xs">Explanation: Because nums[0] + nums[1] == 9, we return [0, 1].</span>
            </div>
            
            <div className="bg-surface p-4 rounded-lg border border-white/5 font-mono text-sm shadow-inner">
              <span className="text-textMuted">Input:</span> nums = [3,2,4], target = 6 <br/>
              <span className="text-textMuted">Output:</span> [1,2]
            </div>
          </div>
        </section>

        {/* Center/Right Side: Editor & Execution */}
        <section className="flex-1 flex flex-col bg-void relative">
          
          {/* Editor Header Toolbar */}
          <div className="h-12 flex items-center px-4 bg-surface border-b border-surfaceHover justify-between flex-shrink-0">
            <div className="flex items-center gap-3">
              <TerminalSquare className="w-4 h-4 text-textMuted" />
              <select 
                value={myLanguage} 
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-void border border-white/10 text-textMain text-sm px-3 py-1 font-mono rounded cursor-pointer outline-none focus:border-primary transition-colors"
                title="Select Language"
              >
                <option value="javascript">JavaScript (Node)</option>
                <option value="python">Python 3</option>
                <option value="cpp">C++ (GCC)</option>
              </select>
            </div>
            <div className="flex items-center gap-4">
               {/* Small active sync indicator */}
               <div className="flex items-center gap-1.5 opacity-50 text-xs font-mono">
                 <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse"></span>
               </div>
            </div>
          </div>

          {/* Monaco Editor Wrapper */}
          <div className="flex-1 relative">
            <Editor
              height="100%"
              theme="vs-dark"
              language={myLanguage}
              value={myCode}
              onChange={(val) => setMyCode(val || '')}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                fontFamily: "'JetBrains Mono', monospace",
                scrollBeyondLastLine: false,
                padding: { top: 24, bottom: 24 },
                smoothScrolling: true,
                cursorBlinking: "smooth",
                renderLineHighlight: "all",
              }}
            />
          </div>

          {/* Execution Result Terminal Panel */}
          {lastExecutionResult && (
            <div className={`h-64 flex-shrink-0 border-t ${lastExecutionResult.success ? 'border-success/20 bg-success/5' : 'border-danger/20 bg-danger/5'} p-0 font-mono text-sm overflow-hidden flex flex-col transition-all duration-500 animate-slide-up`}>
              <div className={`px-4 py-2 border-b flex items-center justify-between ${lastExecutionResult.success ? 'border-success/20 bg-success/10' : 'border-danger/20 bg-danger/10'}`}>
                <div className="flex items-center gap-3">
                  {lastExecutionResult.success ? <CheckCircle2 className="w-5 h-5 text-success" /> : <AlertCircle className="w-5 h-5 text-danger" />}
                  <h3 className={`font-bold tracking-widest uppercase ${lastExecutionResult.success ? 'text-success' : 'text-danger'}`}>
                    {lastExecutionResult.is_run_code ? (lastExecutionResult.success ? 'Sample Run Passed' : 'Sample Run Failed') : (lastExecutionResult.success ? 'Submission Accepted' : 'Submission Failed')}
                  </h3>
                </div>
                <div className="text-xs text-textMuted tracking-widest font-bold">RUNTIME: {lastExecutionResult.runtime_ms}ms</div>
              </div>
              
              <div className="p-4 flex-1 overflow-y-auto custom-scrollbar flex flex-col gap-4">
                
                {/* Rule-Based Smart Feedback Engine */}
                {!lastExecutionResult.success && lastExecutionResult.output && (
                  <div className="p-3 bg-danger/10 border border-danger/20 rounded shadow-inner text-danger/90">
                    <span className="font-bold uppercase tracking-widest text-[10px] block mb-1 opacity-80">Smart Hint</span>
                    {lastExecutionResult.error?.toLowerCase().includes("memory") ? "Memory Exhausted: Check for infinite loops or massive variable initializations." : 
                     lastExecutionResult.error?.toLowerCase().includes("time") ? "Timeout Exceeded: Optimize your Big O efficiency." :
                     "Syntax or Output validation failed: Double-check your loop indexes and assure you are hitting proper algorithmic edge cases natively returning the explicit matching array!"}
                  </div>
                )}

                {/* LeetCode Test Case Iteration Blocks */}
                {lastExecutionResult.test_details && lastExecutionResult.test_details.length > 0 ? (
                  <div className="space-y-4">
                     {lastExecutionResult.test_details.map((test: any, idx: number) => (
                        <div key={idx} className={`p-4 rounded border shadow-sm ${test.passed ? 'bg-void/50 border-success/10' : 'bg-void border-danger/20'}`}>
                           <div className="font-bold tracking-widest uppercase text-xs mb-3 flex justify-between">
                              <span className="text-textMuted">Test Case {test.id}</span>
                              <span className={test.passed ? 'text-success' : 'text-danger'}>{test.passed ? 'PASSED' : 'FAILED'}</span>
                           </div>
                           <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-mono">
                              <div>
                                <span className="text-textMuted/60 block mb-1">Input</span>
                                <div className="p-2 bg-surface rounded border border-white/5 break-all">{test.input}</div>
                              </div>
                              <div>
                                <span className="text-textMuted/60 block mb-1">Expected Output</span>
                                <div className="p-2 bg-surface rounded border border-white/5 break-all">{test.expected}</div>
                              </div>
                              <div className="md:col-span-2">
                                <span className={test.passed ? 'text-success/80 block mb-1' : 'text-danger/80 block mb-1'}>Your Output</span>
                                <div className={`p-2 rounded border break-all ${test.passed ? 'bg-success/5 border-success/10' : 'bg-danger/10 border-danger/20'}`}>{test.actual || "Empty Trace"}</div>
                              </div>
                           </div>
                        </div>
                     ))}
                  </div>
                ) : (
                  <div>
                    <span className="text-textMuted uppercase text-xs font-bold tracking-widest">Output Trace Logs</span>
                    <div className={`mt-2 p-3 rounded bg-void border border-white/5 whitespace-pre-wrap ${lastExecutionResult.error ? 'text-danger text-opacity-90' : 'text-textMain'}`}>
                      {lastExecutionResult.error || lastExecutionResult.output || 'No output tracked.'}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Action Interface (Sticky Bottom) */}
          <div className="h-20 flex-shrink-0 flex items-center justify-between px-6 border-t border-surfaceHover bg-surface z-10 shadow-[0_-5px_20px_rgba(0,0,0,0.3)]">
            
            {/* Enemy Real-Time Progress Bar */}
            <div className="flex-1 max-w-sm flex items-center gap-4 relative">
              
              {showOpponentPopup && (
                <div className="absolute -top-8 left-16 bg-danger text-white text-[10px] font-bold px-2 py-1 rounded animate-slide-up shadow-[0_0_10px_rgba(255,46,99,0.5)]">
                  Enemy Progressing!
                </div>
              )}
              
              <div className={`text-xs font-mono font-bold uppercase tracking-widest shrink-0 transition-colors ${showOpponentPopup ? 'text-danger' : 'text-textMuted'}`}>Enemy</div>
              <div className={`flex-1 h-2 bg-void rounded-full overflow-hidden border transition-all ${showOpponentPopup ? 'border-danger/50' : 'border-white/5'}`}>
                <div 
                  className={`h-full bg-gradient-to-r from-accent to-[#ff6b95] transition-all duration-1000 ease-in-out ${showOpponentPopup ? 'shadow-[0_0_15px_rgba(255,46,99,1)] scale-y-110' : 'shadow-[0_0_10px_rgba(255,46,99,0.4)]'}`}
                  style={{ width: `${opponentProgress}%` }}
                ></div>
              </div>
              <div className="text-xs font-mono font-bold text-accent shrink-0 w-8 text-right">{opponentProgress}%</div>
            </div>

            <div className="flex items-center gap-3">
              <button 
                onClick={handleRunCode}
                disabled={isSubmitting || isRunning}
                className="flex items-center justify-center w-36 gap-2 px-6 py-2.5 bg-surfaceHover border border-white/10 hover:bg-white/5 hover:border-white/20 text-textMain rounded transition-all font-mono text-xs font-bold tracking-widest uppercase disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRunning ? <span className="animate-pulse">Loading...</span> : <><Play size={15} /> Run Code</>}
              </button>
              <button 
                onClick={handleSubmitCode}
                disabled={isSubmitting || isRunning}
                className="neon-button rounded w-36"
              >
                {isSubmitting ? (
                  <span className="animate-pulse text-xs">SUBMITTING...</span>
                ) : (
                  <>
                    <Send size={15} />
                    <span className="mt-[2px] text-xs">Submit Code</span>
                  </>
                )}
              </button>
            </div>
          </div>
          
        </section>

      </main>
    </div>
  );
}
