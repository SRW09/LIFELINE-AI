'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { api, Task, Reminder, Mode, Priority, TaskStatus, TaskExtraction } from '@/lib/api';

// ─── Helpers ────────────────────────────────────────────────────────────────

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(d: Date): string {
  return d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function msToCountdown(ms: number): string {
  if (ms <= 0) return 'Overdue';
  const totalSecs = Math.floor(ms / 1000);
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

function hoursUntil(deadline: string): number {
  return (new Date(deadline).getTime() - Date.now()) / 3_600_000;
}

const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string }> = {
  CRITICAL: { label: 'CRITICAL', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
  HIGH:     { label: 'HIGH',     color: '#F97316', bg: 'rgba(249,115,22,0.12)' },
  MEDIUM:   { label: 'MEDIUM',  color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  LOW:      { label: 'LOW',     color: '#6B7280', bg: 'rgba(107,114,128,0.12)' },
};

const MODE_META: Record<Mode, { label: string; color: string; emoji: string }> = {
  MONK:      { label: 'Monk',      color: '#A78BFA', emoji: '🧘' },
  CALM:      { label: 'Calm',      color: '#38BDF8', emoji: '🌊' },
  HYPER:     { label: 'Hyper',     color: '#F59E0B', emoji: '⚡' },
  EMERGENCY: { label: 'Emergency', color: '#EF4444', emoji: '🚨' },
  AUTO:      { label: 'Auto',      color: '#10B981', emoji: '🤖' },
};

const LEVEL_META: Record<number, { label: string; color: string; bg: string }> = {
  1: { label: 'L1', color: '#10B981', bg: 'rgba(16,185,129,0.12)' },
  2: { label: 'L2', color: '#F59E0B', bg: 'rgba(245,158,11,0.12)' },
  3: { label: 'L3', color: '#F97316', bg: 'rgba(249,115,22,0.12)' },
  4: { label: 'L4', color: '#EF4444', bg: 'rgba(239,68,68,0.12)' },
};

// ─── Shimmer ────────────────────────────────────────────────────────────────

function ShimmerCard({ h = 80 }: { h?: number }) {
  return (
    <div className="shimmer" style={{ borderRadius: 12, height: h, flex: 1 }} />
  );
}

// ─── Modal ───────────────────────────────────────────────────────────────────

interface ModalProps {
  extraction?: TaskExtraction | null;
  onClose: () => void;
  onSave: (data: { title: string; deadline: string; priority: Priority; mode: Mode }) => Promise<void>;
}

function CreateTaskModal({ extraction, onClose, onSave }: ModalProps) {
  const [title, setTitle] = useState(extraction?.taskTitle || '');
  const [deadline, setDeadline] = useState(() => {
    if (extraction?.deadline) {
      const d = new Date(extraction.deadline);
      return d.toISOString().slice(0, 16);
    }
    const d = new Date(Date.now() + 3_600_000);
    return d.toISOString().slice(0, 16);
  });
  const [priority, setPriority] = useState<Priority>(extraction?.priority || 'MEDIUM');
  const [mode, setMode] = useState<Mode>('CALM');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const handleSave = async () => {
    if (!title.trim()) { setErr('Title is required'); return; }
    if (!deadline)      { setErr('Deadline is required'); return; }
    setSaving(true);
    try {
      await onSave({ title: title.trim(), deadline, priority, mode });
      onClose();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'rgba(8,8,20,0.8)', border: '1px solid #1E1E30',
    borderRadius: 8, padding: '10px 14px', color: '#E2E8F0', fontSize: 14,
    fontFamily: 'Inter, sans-serif', outline: 'none', transition: 'border-color 0.2s',
    boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = { fontSize: 12, color: '#6B7280', fontWeight: 600, marginBottom: 6, display: 'block' };

  return (
    <div className="overlay-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 500, width: '90vw' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#E2E8F0' }}>✨ Create Task</h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#6B7280', fontSize: 20, cursor: 'pointer' }}>×</button>
        </div>

        {err && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 8, padding: '8px 12px', color: '#EF4444', fontSize: 13, marginBottom: 14 }}>
            {err}
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={labelStyle}>Task Title *</label>
            <input style={inputStyle} value={title} onChange={e => setTitle(e.target.value)} placeholder="What needs to be done?" />
          </div>
          <div>
            <label style={labelStyle}>Deadline *</label>
            <input type="datetime-local" style={inputStyle} value={deadline} onChange={e => setDeadline(e.target.value)} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label style={labelStyle}>Priority</label>
              <select style={{ ...inputStyle, appearance: 'none' }} value={priority} onChange={e => setPriority(e.target.value as Priority)}>
                <option value="CRITICAL">🔴 Critical</option>
                <option value="HIGH">🟠 High</option>
                <option value="MEDIUM">🟡 Medium</option>
                <option value="LOW">⚪ Low</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Mode</label>
              <select style={{ ...inputStyle, appearance: 'none' }} value={mode} onChange={e => setMode(e.target.value as Mode)}>
                <option value="MONK">🧘 Monk</option>
                <option value="CALM">🌊 Calm</option>
                <option value="HYPER">⚡ Hyper</option>
                <option value="EMERGENCY">🚨 Emergency</option>
                <option value="AUTO">🤖 Auto</option>
              </select>
            </div>
          </div>

          {extraction?.subtasks && extraction.subtasks.length > 0 && (
            <div style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 8, padding: 12 }}>
              <div style={{ fontSize: 11, color: '#A78BFA', fontWeight: 700, marginBottom: 6 }}>AI SUBTASKS</div>
              {extraction.subtasks.map((st, i) => (
                <div key={i} style={{ fontSize: 13, color: '#9CA3AF', padding: '2px 0' }}>• {st}</div>
              ))}
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, marginTop: 22 }}>
          <button onClick={onClose} style={{
            flex: 1, padding: '11px 0', background: 'transparent', border: '1px solid #1E1E30',
            borderRadius: 8, color: '#6B7280', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
          }}>Cancel</button>
          <button onClick={handleSave} disabled={saving} style={{
            flex: 2, padding: '11px 0', background: saving ? '#4C1D95' : '#7C3AED',
            border: 'none', borderRadius: 8, color: 'white', fontSize: 14, fontWeight: 700,
            cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
            boxShadow: '0 0 20px rgba(124,58,237,0.3)',
          }}>
            {saving ? '⏳ Saving...' : '✨ Create Task'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [mode, setMode] = useState<Mode>('CALM');
  const [userName, setUserName] = useState('there');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now, setNow] = useState(new Date());

  // Quick-add state
  const [quickText, setQuickText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extraction, setExtraction] = useState<TaskExtraction | null>(null);
  const [showModal, setShowModal] = useState(false);

  // Poll timer ref
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Clock tick
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const fetchAll = useCallback(async () => {
    try {
      const [taskRes, reminderRes, modeRes] = await Promise.all([
        api.getTasks(),
        api.getReminders(),
        api.getMode(),
      ]);
      setTasks(taskRes.tasks);
      setReminders(reminderRes.reminders);
      setMode(modeRes.currentMode);
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('lifeline_user');
    if (stored) {
      try { setUserName(JSON.parse(stored).name || 'there'); } catch {}
    }
    fetchAll();
    pollRef.current = setInterval(fetchAll, 30_000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [fetchAll]);

  // Derived stats
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const tasksToday = tasks.filter(t => new Date(t.createdAt) >= todayStart).length;
  const completedToday = tasks.filter(t => t.completedAt && new Date(t.completedAt) >= todayStart).length;
  const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS');
  const urgentTasks = tasks.filter(t => t.status !== 'COMPLETED' && t.status !== 'MISSED' && hoursUntil(t.deadline) < 6 && hoursUntil(t.deadline) > 0);
  const latestReminder = reminders.find(r => r.status === 'PENDING');

  // Streak from localStorage user
  const storedUser = typeof window !== 'undefined' ? localStorage.getItem('lifeline_user') : null;
  const userObj = storedUser ? (() => { try { return JSON.parse(storedUser); } catch { return null; } })() : null;
  const streak = userObj?.streak ?? 0;
  const productivityScore = userObj?.completionRate ? Math.round(userObj.completionRate * 100) : Math.min(100, Math.round((completedToday / Math.max(tasksToday, 1)) * 100));

  const modeMeta = MODE_META[mode];

  // ── Handlers ────────────────────────────────────────────────────

  const handleExtract = async () => {
    if (!quickText.trim()) return;
    setExtracting(true);
    try {
      const res = await api.extractTask(quickText);
      setExtraction(res.extracted);
      setShowModal(true);
    } catch {
      setExtraction(null);
      setShowModal(true);
    } finally {
      setExtracting(false);
    }
  };

  const handleCreateTask = async (data: { title: string; deadline: string; priority: Priority; mode: Mode }) => {
    await api.createTask({ ...data, source: 'MANUAL', sourceText: quickText });
    setQuickText('');
    setExtraction(null);
    await fetchAll();
  };

  const handleMarkDone = async (taskId: string) => {
    await api.updateTask(taskId, { status: 'COMPLETED' as TaskStatus, completionPct: 100 });
    await fetchAll();
  };

  const handleMarkInProgress = async (taskId: string) => {
    await api.updateTask(taskId, { status: 'IN_PROGRESS' as TaskStatus });
    await fetchAll();
  };

  const handleAcknowledge = async (reminderId: string) => {
    await api.acknowledgeReminder(reminderId);
    await fetchAll();
  };

  const handleSnooze = async (reminderId: string) => {
    await api.snoozeReminder(reminderId, 30);
    await fetchAll();
  };

  // ── Styles ───────────────────────────────────────────────────────

  const pageStyle: React.CSSProperties = {
    padding: '28px 32px',
    maxWidth: 1200,
    margin: '0 auto',
    animation: 'fadeIn 0.4s ease-out',
  };

  const sectionTitle: React.CSSProperties = {
    fontSize: 14,
    fontWeight: 700,
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: '0.8px',
    marginBottom: 14,
  };

  return (
    <div style={pageStyle}>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 28 }}>
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, color: '#E2E8F0', marginBottom: 4 }}>
            {getGreeting()}, {userName}! 👋
          </h1>
          <div style={{ fontSize: 13, color: '#6B7280' }}>
            {formatDate(now)} · <span style={{ fontFamily: 'monospace', color: '#A78BFA' }}>{formatTime(now)}</span>
          </div>
        </div>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          background: `${modeMeta.color}18`, border: `1px solid ${modeMeta.color}40`,
          borderRadius: 20, padding: '7px 14px',
        }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', background: modeMeta.color, animation: 'pulse 2s infinite', boxShadow: `0 0 6px ${modeMeta.color}` }} />
          <span style={{ fontSize: 13, fontWeight: 700, color: modeMeta.color }}>{modeMeta.emoji} {modeMeta.label} Mode</span>
        </div>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: 10, padding: '12px 16px', color: '#EF4444', fontSize: 14, marginBottom: 20 }}>
          ⚠️ {error}
        </div>
      )}

      {/* ── Quick Stats ─────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 28 }}>
        {loading ? (
          [0,1,2,3].map(i => <ShimmerCard key={i} h={110} />)
        ) : (
          <>
            {/* Tasks Today */}
            <StatCard
              icon="📋"
              label="Tasks Today"
              value={tasksToday}
              sub="created today"
              color="#3B82F6"
            />
            {/* Completed Today */}
            <StatCard
              icon="✅"
              label="Completed"
              value={completedToday}
              sub={`of ${tasksToday} today`}
              color="#10B981"
            />
            {/* Streak */}
            <div style={{ background: '#131320', border: '1px solid #1E1E30', borderRadius: 12, padding: '18px 20px', transition: 'all 0.2s' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 22, animation: 'streak-fire 1.5s ease-in-out infinite', display: 'inline-block' }}>🔥</span>
                <span style={{ fontSize: 11, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Streak</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: '#F59E0B', lineHeight: 1 }}>{streak}</div>
              <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>days in a row</div>
            </div>
            {/* Productivity Score */}
            <div style={{ background: '#131320', border: '1px solid #1E1E30', borderRadius: 12, padding: '18px 20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span style={{ fontSize: 18 }}>⚡</span>
                <span style={{ fontSize: 11, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Productivity</span>
              </div>
              <div style={{ fontSize: 32, fontWeight: 900, color: productivityScore >= 70 ? '#10B981' : productivityScore >= 40 ? '#F59E0B' : '#EF4444', lineHeight: 1 }}>{productivityScore}%</div>
              <div style={{ marginTop: 8, height: 4, borderRadius: 2, background: '#1E1E30', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${productivityScore}%`, borderRadius: 2, background: productivityScore >= 70 ? '#10B981' : productivityScore >= 40 ? '#F59E0B' : '#EF4444', transition: 'width 0.6s ease' }} />
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── Urgent Tasks ────────────────────────────────────────────── */}
      {!loading && urgentTasks.length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <div style={{ ...sectionTitle, color: '#EF4444' }}>
            🚨 Urgent — Due within 6 hours ({urgentTasks.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {urgentTasks.map(task => {
              const msTil = new Date(task.deadline).getTime() - Date.now();
              const isCritical = msTil < 2 * 3_600_000;
              const pm = PRIORITY_META[task.priority];
              return (
                <div
                  key={task.id}
                  className="task-card"
                  style={{ borderLeft: `3px solid ${pm.color}`, display: 'flex', alignItems: 'center', gap: 14 }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: '#E2E8F0' }}>{task.title}</span>
                      <span className="badge" style={{ color: pm.color, background: pm.bg, border: `1px solid ${pm.color}30` }}>
                        {pm.label}
                      </span>
                      {task.aiPriorityScore && (
                        <span style={{ fontSize: 11, color: '#A78BFA' }}>⭐ {task.aiPriorityScore}/10</span>
                      )}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <span className={isCritical ? 'countdown-critical' : 'countdown-urgent'} style={{ fontSize: 13 }}>
                        ⏱ {msToCountdown(msTil)}
                      </span>
                      <div style={{ flex: 1, height: 4, borderRadius: 2, background: '#1E1E30', overflow: 'hidden', maxWidth: 160 }}>
                        <div style={{ height: '100%', width: `${task.completionPct}%`, background: pm.color, borderRadius: 2, transition: 'width 0.6s ease' }} />
                      </div>
                      <span style={{ fontSize: 11, color: '#6B7280' }}>{task.completionPct}%</span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleMarkDone(task.id)}
                    style={{ padding: '7px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, color: '#10B981', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
                  >
                    ✓ Done
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Active Tasks ─────────────────────────────────────────────── */}
      <section style={{ marginBottom: 28 }}>
        <div style={sectionTitle}>⚙️ In Progress ({inProgressTasks.length})</div>
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <ShimmerCard h={60} />
            <ShimmerCard h={60} />
          </div>
        ) : inProgressTasks.length === 0 ? (
          <div style={{ background: '#131320', border: '1px solid #1E1E30', borderRadius: 12, padding: 28, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 10 }}>🏖️</div>
            <div style={{ color: '#6B7280', fontSize: 14 }}>No tasks in progress. Start one from your task list!</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {inProgressTasks.map(task => {
              const pm = PRIORITY_META[task.priority];
              return (
                <div key={task.id} className="task-card" style={{ borderLeft: `3px solid ${pm.color}`, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#E2E8F0', marginBottom: 4 }}>{task.title}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span className="badge" style={{ color: pm.color, background: pm.bg }}>
                        {pm.label}
                      </span>
                      <span style={{ fontSize: 12, color: '#6B7280' }}>
                        Due: {new Date(task.deadline).toLocaleDateString()} {new Date(task.deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                  <button
                    onClick={() => handleMarkDone(task.id)}
                    style={{ padding: '7px 14px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: 8, color: '#10B981', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
                  >
                    ✓ Mark Done
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── Pending Tasks (quick start) ─────────────────────────────── */}
      {!loading && tasks.filter(t => t.status === 'PENDING').length > 0 && (
        <section style={{ marginBottom: 28 }}>
          <div style={sectionTitle}>📌 Pending Tasks</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {tasks.filter(t => t.status === 'PENDING').slice(0, 5).map(task => {
              const pm = PRIORITY_META[task.priority];
              return (
                <div key={task.id} className="task-card" style={{ borderLeft: `3px solid ${pm.color}`, display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: '#E2E8F0', marginBottom: 4 }}>{task.title}</div>
                    <div style={{ fontSize: 12, color: '#6B7280' }}>
                      Due: {new Date(task.deadline).toLocaleDateString()}
                    </div>
                  </div>
                  <button
                    onClick={() => handleMarkInProgress(task.id)}
                    style={{ padding: '7px 14px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.2)', borderRadius: 8, color: '#3B82F6', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
                  >
                    ▶ Start
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ── Empty State ──────────────────────────────────────────────── */}
      {!loading && tasks.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 24px', background: '#131320', border: '1px solid #1E1E30', borderRadius: 16, marginBottom: 28 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🎯</div>
          <div style={{ fontSize: 18, fontWeight: 700, color: '#E2E8F0', marginBottom: 8 }}>No tasks yet!</div>
          <div style={{ fontSize: 14, color: '#6B7280' }}>Use the quick-add below to create your first task with AI.</div>
        </div>
      )}

      {/* ── AI Re-engagement Panel ──────────────────────────────────── */}
      {!loading && latestReminder && (
        <section style={{ marginBottom: 28 }}>
          <div style={sectionTitle}>🤖 AI Re-engagement</div>
          <div style={{ background: '#131320', border: '1px solid #252540', borderRadius: 12, padding: 20 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
              <div style={{ fontSize: 24 }}>🔔</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  {(() => {
                    const lm = LEVEL_META[latestReminder.level] || LEVEL_META[1];
                    return (
                      <span className="badge" style={{ color: lm.color, background: lm.bg, border: `1px solid ${lm.color}30` }}>
                        {lm.label}
                      </span>
                    );
                  })()}
                  {latestReminder.task && (
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#E2E8F0' }}>
                      {latestReminder.task.title}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: 14, color: '#9CA3AF', marginBottom: 14, lineHeight: 1.5 }}>
                  {latestReminder.message || 'You have a pending task that needs your attention. Time to get back on track!'}
                </p>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button
                    onClick={() => handleAcknowledge(latestReminder.id)}
                    style={{ padding: '8px 18px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', borderRadius: 8, color: '#10B981', fontSize: 13, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    ✓ Acknowledge
                  </button>
                  <button
                    onClick={() => handleSnooze(latestReminder.id)}
                    style={{ padding: '8px 18px', background: 'transparent', border: '1px solid #1E1E30', borderRadius: 8, color: '#6B7280', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
                  >
                    💤 Snooze 30m
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* ── Quick Add Task ───────────────────────────────────────────── */}
      <section style={{ position: 'sticky', bottom: 24, zIndex: 40 }}>
        <div style={{ background: '#131320', border: '1px solid #252540', borderRadius: 14, padding: '14px 16px', boxShadow: '0 8px 32px rgba(0,0,0,0.4)', backdropFilter: 'blur(12px)' }}>
          <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 700, letterSpacing: '0.5px', marginBottom: 10 }}>
            ⚡ QUICK ADD TASK
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              className="input"
              style={{ flex: 1 }}
              value={quickText}
              onChange={e => setQuickText(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleExtract()}
              placeholder="Describe your task in natural language... (e.g. 'Submit report to manager by Friday 5pm')"
            />
            <button
              onClick={handleExtract}
              disabled={extracting || !quickText.trim()}
              style={{
                padding: '10px 20px', background: extracting ? '#4C1D95' : '#7C3AED',
                border: 'none', borderRadius: 8, color: 'white', fontSize: 13, fontWeight: 700,
                cursor: extracting || !quickText.trim() ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', whiteSpace: 'nowrap', transition: 'background 0.2s',
                boxShadow: '0 0 20px rgba(124,58,237,0.25)',
                display: 'flex', alignItems: 'center', gap: 6,
              }}
            >
              {extracting ? (
                <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span> Extracting...</>
              ) : (
                <>🤖 Create with AI</>
              )}
            </button>
            <button
              onClick={() => { setExtraction(null); setShowModal(true); }}
              style={{ padding: '10px 14px', background: 'transparent', border: '1px solid #1E1E30', borderRadius: 8, color: '#6B7280', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}
              title="Manual entry"
            >
              +
            </button>
          </div>
        </div>
      </section>

      {/* ── Modal ───────────────────────────────────────────────────── */}
      {showModal && (
        <CreateTaskModal
          extraction={extraction}
          onClose={() => { setShowModal(false); setExtraction(null); }}
          onSave={handleCreateTask}
        />
      )}
    </div>
  );
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color }: {
  icon: string; label: string; value: number; sub: string; color: string;
}) {
  return (
    <div style={{ background: '#131320', border: '1px solid #1E1E30', borderRadius: 12, padding: '18px 20px', transition: 'all 0.2s' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
        <span style={{ fontSize: 18 }}>{icon}</span>
        <span style={{ fontSize: 11, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>{label}</span>
      </div>
      <div style={{ fontSize: 32, fontWeight: 900, color, lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: 12, color: '#6B7280', marginTop: 4 }}>{sub}</div>
    </div>
  );
}
