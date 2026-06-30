'use client';

import { useState, useEffect, useRef } from 'react';
import { api, Task, Mode } from '@/lib/api';

const MOTIVATIONAL_QUOTES = [
  "Focus is a muscle. The more you practice avoiding distraction, the stronger it gets.",
  "You don't need more time, you need more focus.",
  "Deep work is the superpower of the 21st century.",
  "Starve your distractions, feed your focus.",
  "One task at a time. Total presence. Unstoppable progress.",
  "The shorter the deadline, the deeper the flow state."
];

export default function FocusPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [durationMins, setDurationMins] = useState(25);
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  const [showConfetti, setShowConfetti] = useState(false);
  const [mode, setMode] = useState<Mode>('MONK');
  const [loading, setLoading] = useState(true);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const [tasksRes, modeRes] = await Promise.all([
          api.getTasks(),
          api.getMode()
        ]);
        const activeTasks = tasksRes.tasks.filter(t => t.status !== 'COMPLETED');
        setTasks(activeTasks);
        if (activeTasks.length > 0) {
          setSelectedTask(activeTasks[0]);
        }
        setMode(modeRes.currentMode);
      } catch (err) {
        console.error('Failed to load focus data:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Rotate motivational quote every 5 mins
  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex(prev => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Timer logic
  useEffect(() => {
    if (isActive && !isPaused) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsActive(false);
            setShowConfetti(true);
            setTimeout(() => setShowConfetti(false), 5000);
            if (selectedTask) {
              // Optionally award points or mark task progress
              api.updateMe({ totalPoints: (parseInt(localStorage.getItem('lifeline_points') || '0') + 50) });
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isActive, isPaused, selectedTask]);

  const startTimer = () => {
    if (timeLeft === 0) setTimeLeft(durationMins * 60);
    setIsActive(true);
    setIsPaused(false);
  };

  const pauseTimer = () => {
    setIsPaused(true);
  };

  const resetTimer = () => {
    setIsActive(false);
    setIsPaused(false);
    setTimeLeft(durationMins * 60);
  };

  const addFiveMins = () => {
    setTimeLeft(prev => prev + 5 * 60);
  };

  const handleDurationChange = (mins: number) => {
    setDurationMins(mins);
    if (!isActive) {
      setTimeLeft(mins * 60);
    }
  };

  // SVG Circle calculation
  const radius = 120;
  const circumference = 2 * Math.PI * radius;
  const totalSecs = durationMins * 60;
  const progress = timeLeft / totalSecs;
  const strokeDashoffset = circumference - progress * circumference;

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div style={{ padding: 32 }}>
        <div className="shimmer" style={{ height: 40, width: 200, borderRadius: 8, marginBottom: 24 }} />
        <div className="shimmer" style={{ height: 400, borderRadius: 16 }} />
      </div>
    );
  }

  return (
    <div style={{ padding: '32px 40px', maxWidth: 1200, margin: '0 auto', position: 'relative' }}>
      {/* Confetti overlay when done */}
      {showConfetti && (
        <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 999, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 80, animation: 'bounce-in 0.5s ease' }}>🎉 🏆 ⚡</div>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 800, color: '#fff', marginBottom: 6 }}>🧘 Focus Timer</h1>
          <p style={{ color: '#6B7280', fontSize: 14 }}>Eliminate distractions and enter deep flow state.</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 12, color: '#6B7280' }}>Current Mode:</span>
          <span className={`badge mode-${mode.toLowerCase()}`} style={{ fontSize: 13, padding: '6px 12px' }}>
            ⚡ {mode}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 32 }}>
        {/* Main Timer Area */}
        <div className="card" style={{ padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 500, position: 'relative', overflow: 'hidden' }}>
          
          {/* Duration Selector pills */}
          {!isActive && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 32, background: '#080814', padding: 6, borderRadius: 30, border: '1px solid #1E1E30' }}>
              {[15, 25, 45, 60].map(mins => (
                <button
                  key={mins}
                  onClick={() => handleDurationChange(mins)}
                  style={{
                    padding: '6px 16px',
                    borderRadius: 20,
                    border: 'none',
                    background: durationMins === mins ? '#7C3AED' : 'transparent',
                    color: durationMins === mins ? '#fff' : '#6B7280',
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                >
                  {mins}m
                </button>
              ))}
            </div>
          )}

          {/* Circular SVG Timer */}
          <div style={{ position: 'relative', width: 300, height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '20px 0' }}>
            <svg width="300" height="300" style={{ transform: 'rotate(-90deg)' }}>
              {/* Background circle */}
              <circle
                cx="150"
                cy="150"
                r={radius}
                stroke="#1E1E30"
                strokeWidth="12"
                fill="transparent"
              />
              {/* Progress circle */}
              <circle
                cx="150"
                cy="150"
                r={radius}
                stroke="#7C3AED"
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
                style={{
                  transition: 'stroke-dashoffset 1s linear',
                  filter: isActive && !isPaused ? 'drop-shadow(0 0 12px rgba(124, 58, 237, 0.6))' : 'none'
                }}
              />
            </svg>

            {/* Time display inside ring */}
            <div style={{ position: 'absolute', textAlign: 'center' }}>
              <div style={{ fontSize: 48, fontWeight: 900, fontFamily: 'monospace', color: '#fff', letterSpacing: -1 }}>
                {formatTime(timeLeft)}
              </div>
              <div style={{ fontSize: 13, color: isActive && !isPaused ? '#34D399' : '#6B7280', fontWeight: 600, marginTop: 4 }}>
                {isActive ? (isPaused ? 'PAUSED' : '🔥 IN FLOW') : 'READY'}
              </div>
            </div>
          </div>

          {/* Active Task display */}
          <div style={{ textAlign: 'center', marginBottom: 32, maxWidth: 400 }}>
            <div style={{ fontSize: 11, color: '#6B7280', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Focusing On</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: selectedTask ? '#A78BFA' : '#6B7280' }}>
              {selectedTask ? selectedTask.title : 'No specific task selected'}
            </div>
          </div>

          {/* Controls */}
          <div style={{ display: 'flex', gap: 16 }}>
            {!isActive ? (
              <button onClick={startTimer} className="btn btn-primary" style={{ padding: '14px 36px', fontSize: 16, borderRadius: 30 }}>
                ▶ Start Session
              </button>
            ) : isPaused ? (
              <button onClick={startTimer} className="btn btn-primary" style={{ padding: '14px 36px', fontSize: 16, borderRadius: 30 }}>
                ▶ Resume
              </button>
            ) : (
              <button onClick={pauseTimer} className="btn" style={{ padding: '14px 36px', fontSize: 16, borderRadius: 30, background: '#374151', color: '#fff' }}>
                ⏸ Pause
              </button>
            )}

            <button onClick={addFiveMins} className="btn btn-ghost" style={{ borderRadius: 30 }}>
              +5 min
            </button>
            <button onClick={resetTimer} className="btn btn-ghost" style={{ borderRadius: 30 }}>
              🔄 Reset
            </button>
          </div>

          {/* Motivational Quote */}
          <div style={{ marginTop: 40, padding: '12px 20px', background: 'rgba(124, 58, 237, 0.05)', borderRadius: 8, border: '1px solid rgba(124, 58, 237, 0.1)', maxWidth: 450, textAlign: 'center' }}>
            <p style={{ fontSize: 12, color: '#9CA3AF', fontStyle: 'italic', margin: 0 }}>
              "{MOTIVATIONAL_QUOTES[quoteIndex]}"
            </p>
          </div>
        </div>

        {/* Sidebar: Task selection */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div className="card" style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, color: '#fff', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>🎯 Select Task</span>
            </h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', maxHeight: 420 }}>
              {tasks.length === 0 ? (
                <div style={{ fontSize: 13, color: '#6B7280', textAlign: 'center', padding: '40px 0' }}>
                  No active tasks. Add some in the Tasks page!
                </div>
              ) : (
                tasks.map(t => {
                  const isSelected = selectedTask?.id === t.id;
                  return (
                    <div
                      key={t.id}
                      onClick={() => setSelectedTask(t)}
                      style={{
                        padding: 12,
                        borderRadius: 8,
                        background: isSelected ? 'rgba(124, 58, 237, 0.15)' : '#0C0C14',
                        border: `1px solid ${isSelected ? '#7C3AED' : '#1E1E30'}`,
                        cursor: 'pointer',
                        transition: 'all 0.15s'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: isSelected ? '#fff' : '#E2E8F0', lineHeight: 1.4 }}>
                          {t.title}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className={`badge priority-${t.priority.toLowerCase()}`} style={{ fontSize: 9, padding: '2px 6px' }}>
                          {t.priority}
                        </span>
                        <span style={{ fontSize: 11, color: '#6B7280' }}>
                          Due {new Date(t.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Monk Mode Banner */}
          <div style={{ padding: 16, borderRadius: 12, background: 'linear-gradient(135deg, rgba(167, 139, 250, 0.1), rgba(124, 58, 237, 0.1))', border: '1px solid rgba(167, 139, 250, 0.3)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: '#A78BFA', marginBottom: 4 }}>🧘 Pro-Tip: Monk Mode</div>
            <p style={{ fontSize: 12, color: '#9CA3AF', margin: 0, lineHeight: 1.5 }}>
              Switching to Monk mode blocks distracting websites in your browser extension during active sessions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
