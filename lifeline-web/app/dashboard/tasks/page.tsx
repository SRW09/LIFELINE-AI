'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { api, Task, Priority, TaskStatus, Mode, TaskExtraction } from '@/lib/api';

// ─── Helpers ────────────────────────────────────────────────────────────────

function relativeTime(deadline: string): { text: string; urgency: 'critical' | 'urgent' | 'normal' | 'past' } {
  const ms = new Date(deadline).getTime() - Date.now();
  const absMs = Math.abs(ms);
  const h = absMs / 3_600_000;
  const m = Math.floor(absMs / 60_000);
  const d = Math.floor(h / 24);

  if (ms < 0) return { text: `${d > 0 ? d + 'd ' : ''}${Math.floor((h % 24))}h ago`, urgency: 'past' };
  if (h < 2)  return { text: `in ${m}m`, urgency: 'critical' };
  if (h < 6)  return { text: `in ${Math.floor(h)}h ${Math.floor((h % 1) * 60)}m`, urgency: 'urgent' };
  if (d < 1)  return { text: `in ${Math.floor(h)}h`, urgency: 'normal' };
  return { text: `in ${d}d`, urgency: 'normal' };
}

const PRIORITY_ORDER: Record<Priority, number> = { CRITICAL: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string; border: string }> = {
  CRITICAL: { label: 'CRITICAL', color: '#EF4444', bg: 'rgba(239,68,68,0.1)',   border: 'rgba(239,68,68,0.25)' },
  HIGH:     { label: 'HIGH',     color: '#F97316', bg: 'rgba(249,115,22,0.1)',  border: 'rgba(249,115,22,0.25)' },
  MEDIUM:   { label: 'MEDIUM',  color: '#F59E0B', bg: 'rgba(245,158,11,0.1)',  border: 'rgba(245,158,11,0.25)' },
  LOW:      { label: 'LOW',     color: '#6B7280', bg: 'rgba(107,114,128,0.1)', border: 'rgba(107,114,128,0.25)' },
};

const STATUS_META: Record<TaskStatus, { label: string; color: string; bg: string }> = {
  PENDING:     { label: 'Pending',     color: '#6B7280', bg: 'rgba(107,114,128,0.12)' },
  IN_PROGRESS: { label: 'In Progress', color: '#3B82F6', bg: 'rgba(59,130,246,0.12)'  },
  COMPLETED:   { label: 'Completed',   color: '#10B981', bg: 'rgba(16,185,129,0.12)'  },
  MISSED:      { label: 'Missed',      color: '#EF4444', bg: 'rgba(239,68,68,0.12)'   },
};

const SOURCE_META: Record<string, { label: string; color: string }> = {
  MANUAL:    { label: 'Manual',    color: '#6B7280' },
  EXTENSION: { label: 'Extension', color: '#3B82F6' },
  VOICE:     { label: 'Voice',     color: '#A78BFA' },
  EMAIL:     { label: 'Email',     color: '#06B6D4' },
};

type FilterTab = 'ALL' | 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'MISSED';
type SortBy = 'deadline' | 'priority' | 'aiScore' | 'created';

// ─── Shimmer ────────────────────────────────────────────────────────────────

function ShimmerCard() {
  return (
    <div className="shimmer" style={{ borderRadius: 12, height: 110, marginBottom: 10 }} />
  );
}

// ─── Delete Confirm ──────────────────────────────────────────────────────────

function DeleteConfirm({ task, onConfirm, onCancel }: { task: Task; onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="overlay-backdrop" onClick={onCancel}>
      <div className="modal" style={{ maxWidth: 380, width: '90vw' }} onClick={e => e.stopPropagation()}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36, marginBottom: 12 }}>🗑️</div>
          <h3 style={{ fontSize: 16, fontWeight: 700, color: '#E2E8F0', marginBottom: 8 }}>Delete Task?</h3>
          <p style={{ fontSize: 14, color: '#6B7280', marginBottom: 20 }}>
            &quot;{task.title}&quot; will be permanently deleted.
          </p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={onCancel} style={{ flex: 1, padding: '10px', background: 'transparent', border: '1px solid #1E1E30', borderRadius: 8, color: '#6B7280', fontSize: 14, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
              Cancel
            </button>
            <button onClick={onConfirm} style={{ flex: 1, padding: '10px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)', borderRadius: 8, color: '#EF4444', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Add Task Modal ──────────────────────────────────────────────────────────

function AddTaskModal({ onClose, onSave }: { onClose: () => void; onSave: () => void }) {
  const [text, setText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [extraction, setExtraction] = useState<TaskExtraction | null>(null);
  const [title, setTitle] = useState('');
  const [deadline, setDeadline] = useState(() => new Date(Date.now() + 3_600_000).toISOString().slice(0, 16));
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [mode, setMode] = useState<Mode>('CALM');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState<'input' | 'form'>('input');

  const handleExtract = async () => {
    if (!text.trim()) return;
    setExtracting(true);
    setError('');
    try {
      const res = await api.extractTask(text);
      const ex = res.extracted;
      setExtraction(ex);
      setTitle(ex.taskTitle || '');
      if (ex.deadline) {
        const d = new Date(ex.deadline);
        setDeadline(d.toISOString().slice(0, 16));
      }
      setPriority(ex.priority || 'MEDIUM');
      setStep('form');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'AI extraction failed');
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) { setError('Title is required'); return; }
    setSaving(true);
    setError('');
    try {
      await api.createTask({ title: title.trim(), deadline, priority, mode, source: 'MANUAL', sourceText: text });
      onSave();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to create task');
    } finally {
      setSaving(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', background: 'rgba(8,8,20,0.8)', border: '1px solid #1E1E30',
    borderRadius: 8, padding: '10px 14px', color: '#E2E8F0', fontSize: 14,
    fontFamily: 'Inter, sans-serif', outline: 'none', boxSizing: 'border-box',
  };
  const labelStyle: React.CSSProperties = { fontSize: 12, color: '#6B7280', fontWeight: 600, marginBottom: 6, display: 'block' };

  return (
    <div className="overlay-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520, width: '92vw', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: '#E2E8F0' }}>
            {step === 'input' ? '🤖 AI Task Extraction' : '✏️ Review & Create'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#6B7280', fontSize: 22, cursor: 'pointer' }}>×</button>
        </div>

        {error && (
          <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 8, padding: '8px 12px', color: '#EF4444', fontSize: 13, marginBottom: 14 }}>
            ⚠️ {error}
          </div>
        )}

        {step === 'input' ? (
          <>
            <label style={labelStyle}>Paste any text containing a task...</label>
            <textarea
              style={{ ...inputStyle, minHeight: 120, resize: 'vertical', lineHeight: 1.6 }}
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="e.g. 'Hey, can you finish the market analysis report by tomorrow 3pm? It's urgent for the board meeting.'"
            />
            <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
              <button
                onClick={() => { setExtraction(null); setTitle(''); setStep('form'); }}
                style={{ flex: 1, padding: '11px', background: 'transparent', border: '1px solid #1E1E30', borderRadius: 8, color: '#6B7280', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}
              >
                Manual Entry →
              </button>
              <button
                onClick={handleExtract}
                disabled={extracting || !text.trim()}
                style={{ flex: 2, padding: '11px', background: extracting ? '#4C1D95' : '#7C3AED', border: 'none', borderRadius: 8, color: 'white', fontSize: 14, fontWeight: 700, cursor: extracting ? 'not-allowed' : 'pointer', fontFamily: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 0 20px rgba(124,58,237,0.3)' }}
              >
                {extracting
                  ? <><span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>✨</span> Extracting...</>
                  : '🤖 Extract with Gemini AI'
                }
              </button>
            </div>
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {extraction?.subtasks && extraction.subtasks.length > 0 && (
              <div style={{ background: 'rgba(124,58,237,0.07)', border: '1px solid rgba(124,58,237,0.2)', borderRadius: 8, padding: 12 }}>
                <div style={{ fontSize: 11, color: '#A78BFA', fontWeight: 700, marginBottom: 6 }}>🤖 AI DETECTED SUBTASKS</div>
                {extraction.subtasks.map((st, i) => (
                  <div key={i} style={{ fontSize: 13, color: '#9CA3AF', padding: '2px 0' }}>• {st}</div>
                ))}
              </div>
            )}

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

            <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
              <button onClick={() => setStep('input')} style={{ flex: 1, padding: '11px', background: 'transparent', border: '1px solid #1E1E30', borderRadius: 8, color: '#6B7280', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Back
              </button>
              <button onClick={handleSave} disabled={saving} style={{ flex: 2, padding: '11px', background: saving ? '#4C1D95' : '#7C3AED', border: 'none', borderRadius: 8, color: 'white', fontSize: 14, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit', boxShadow: '0 0 20px rgba(124,58,237,0.3)' }}>
                {saving ? '⏳ Creating...' : '✨ Create Task'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Task Card ───────────────────────────────────────────────────────────────

interface TaskCardProps {
  task: Task;
  onMarkInProgress: (id: string) => void;
  onMarkDone: (id: string) => void;
  onDelete: (task: Task) => void;
  updating: string | null;
}

function TaskCard({ task, onMarkInProgress, onMarkDone, onDelete, updating }: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);
  const pm = PRIORITY_META[task.priority];
  const sm = STATUS_META[task.status];
  const srcMeta = SOURCE_META[task.source] || SOURCE_META['MANUAL'];
  const rel = relativeTime(task.deadline);

  const urgencyColor =
    rel.urgency === 'critical' ? '#EF4444' :
    rel.urgency === 'urgent'   ? '#F59E0B' :
    rel.urgency === 'past'     ? '#EF4444' : '#6B7280';

  let subtasks: string[] = [];
  if (task.aiSubtasks) {
    try { subtasks = JSON.parse(task.aiSubtasks); } catch { subtasks = [task.aiSubtasks]; }
  }

  const isUpdating = updating === task.id;

  return (
    <div
      className="task-card"
      style={{
        borderLeft: `3px solid ${pm.color}`,
        marginBottom: 10,
        opacity: isUpdating ? 0.6 : 1,
        transition: 'opacity 0.2s',
      }}
    >
      {/* Top row */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1 }}>
          {/* Title + badges */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 15, fontWeight: 700, color: task.status === 'COMPLETED' ? '#6B7280' : '#E2E8F0', textDecoration: task.status === 'COMPLETED' ? 'line-through' : 'none' }}>
              {task.title}
            </span>
            <span className="badge" style={{ color: pm.color, background: pm.bg, border: `1px solid ${pm.border}` }}>
              {pm.label}
            </span>
            <span className="badge" style={{ color: sm.color, background: sm.bg }}>
              {sm.label}
            </span>
            <span className="badge" style={{ color: srcMeta.color, background: `${srcMeta.color}15`, fontSize: 10 }}>
              {srcMeta.label}
            </span>
          </div>

          {/* Meta row */}
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
            {/* Deadline */}
            <span style={{ fontSize: 12, color: urgencyColor, fontWeight: rel.urgency !== 'normal' ? 700 : 400, display: 'flex', alignItems: 'center', gap: 4 }}>
              ⏰ {rel.text}
              {rel.urgency === 'critical' && <span style={{ animation: 'pulse 1s infinite', display: 'inline-block' }}>🔴</span>}
            </span>

            {/* AI Score */}
            {task.aiPriorityScore != null && (
              <span style={{ fontSize: 12, color: '#A78BFA', display: 'flex', alignItems: 'center', gap: 3 }}>
                ⭐ <strong>{task.aiPriorityScore}</strong>/10
              </span>
            )}

            {/* Completion % */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 80, height: 4, borderRadius: 2, background: '#1E1E30', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${task.completionPct}%`, background: pm.color, borderRadius: 2, transition: 'width 0.5s ease' }} />
              </div>
              <span style={{ fontSize: 11, color: '#6B7280' }}>{task.completionPct}%</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
          {task.status === 'PENDING' && (
            <button
              onClick={() => onMarkInProgress(task.id)}
              disabled={isUpdating}
              style={{ padding: '6px 12px', background: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.25)', borderRadius: 7, color: '#3B82F6', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
            >
              ▶ Start
            </button>
          )}
          {(task.status === 'PENDING' || task.status === 'IN_PROGRESS') && (
            <button
              onClick={() => onMarkDone(task.id)}
              disabled={isUpdating}
              style={{ padding: '6px 12px', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 7, color: '#10B981', fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}
            >
              ✓ Done
            </button>
          )}
          <button
            onClick={() => onDelete(task)}
            style={{ padding: '6px 10px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 7, color: '#EF4444', fontSize: 12, cursor: 'pointer', fontFamily: 'inherit' }}
            title="Delete task"
          >
            🗑
          </button>
        </div>
      </div>

      {/* AI Subtasks (collapsible) */}
      {subtasks.length > 0 && (
        <div style={{ marginTop: 10, borderTop: '1px solid #1E1E30', paddingTop: 10 }}>
          <button
            onClick={() => setExpanded(!expanded)}
            style={{ background: 'none', border: 'none', color: '#A78BFA', fontSize: 12, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', padding: 0, display: 'flex', alignItems: 'center', gap: 4 }}
          >
            {expanded ? '▾' : '▸'} AI Subtasks ({subtasks.length})
          </button>
          {expanded && (
            <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {subtasks.map((st, i) => (
                <label key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    style={{ accentColor: '#7C3AED', width: 14, height: 14 }}
                    defaultChecked={task.status === 'COMPLETED'}
                    readOnly={task.status === 'COMPLETED'}
                  />
                  <span style={{ fontSize: 13, color: '#9CA3AF' }}>{st}</span>
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('ALL');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('deadline');
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [updating, setUpdating] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await api.getTasks();
      setTasks(res.tasks);
      setError('');
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleMarkInProgress = async (id: string) => {
    setUpdating(id);
    try {
      await api.updateTask(id, { status: 'IN_PROGRESS' });
      await fetchTasks();
    } finally { setUpdating(null); }
  };

  const handleMarkDone = async (id: string) => {
    setUpdating(id);
    try {
      await api.updateTask(id, { status: 'COMPLETED', completionPct: 100 });
      await fetchTasks();
    } finally { setUpdating(null); }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteTask(deleteTarget.id);
      setDeleteTarget(null);
      await fetchTasks();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  // Filtering + Sorting
  const filteredTasks = useMemo(() => {
    let filtered = tasks;

    if (activeTab !== 'ALL') {
      filtered = filtered.filter(t => t.status === activeTab);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(t => t.title.toLowerCase().includes(q) || t.description?.toLowerCase().includes(q));
    }

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'deadline':
          return new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
        case 'priority':
          return PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority];
        case 'aiScore':
          return (b.aiPriorityScore ?? 0) - (a.aiPriorityScore ?? 0);
        case 'created':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });
  }, [tasks, activeTab, search, sortBy]);

  // Tab counts
  const counts: Record<FilterTab, number> = {
    ALL:         tasks.length,
    PENDING:     tasks.filter(t => t.status === 'PENDING').length,
    IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS').length,
    COMPLETED:   tasks.filter(t => t.status === 'COMPLETED').length,
    MISSED:      tasks.filter(t => t.status === 'MISSED').length,
  };

  const TABS: { key: FilterTab; label: string; color?: string }[] = [
    { key: 'ALL',         label: 'All' },
    { key: 'PENDING',     label: 'Pending' },
    { key: 'IN_PROGRESS', label: 'In Progress', color: '#3B82F6' },
    { key: 'COMPLETED',   label: 'Completed',   color: '#10B981' },
    { key: 'MISSED',      label: 'Missed',      color: '#EF4444' },
  ];

  const inputStyle: React.CSSProperties = {
    background: 'rgba(8,8,20,0.8)', border: '1px solid #1E1E30', borderRadius: 8,
    padding: '9px 14px', color: '#E2E8F0', fontSize: 14, fontFamily: 'Inter, sans-serif',
    outline: 'none', transition: 'border-color 0.2s',
  };

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100, margin: '0 auto', animation: 'fadeIn 0.4s ease-out' }}>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: '#E2E8F0' }}>✅ My Tasks</h1>
          <div style={{ fontSize: 13, color: '#6B7280', marginTop: 2 }}>
            {tasks.length} total · {counts['IN_PROGRESS']} active · {counts['COMPLETED']} completed
          </div>
        </div>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 10, padding: '12px 16px', color: '#EF4444', fontSize: 14, marginBottom: 18 }}>
          ⚠️ {error}
        </div>
      )}

      {/* ── Filter Tabs ─────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
        {TABS.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              padding: '7px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600,
              cursor: 'pointer', fontFamily: 'inherit', border: 'none', transition: 'all 0.15s',
              background: activeTab === tab.key
                ? (tab.color ? `${tab.color}20` : 'rgba(124,58,237,0.15)')
                : 'rgba(255,255,255,0.04)',
              color: activeTab === tab.key ? (tab.color || '#A78BFA') : '#6B7280',
              outline: activeTab === tab.key ? `1px solid ${tab.color || '#7C3AED'}50` : '1px solid transparent',
            }}
          >
            {tab.label} <span style={{ fontSize: 11, opacity: 0.7 }}>({counts[tab.key]})</span>
          </button>
        ))}
      </div>

      {/* ── Search + Sort ────────────────────────────────────────────── */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <span style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#6B7280', fontSize: 14, pointerEvents: 'none' }}>🔍</span>
          <input
            style={{ ...inputStyle, paddingLeft: 36, width: '100%', boxSizing: 'border-box' }}
            placeholder="Search tasks..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 12, color: '#6B7280', whiteSpace: 'nowrap' }}>Sort:</span>
          <select
            style={{ ...inputStyle, appearance: 'none', cursor: 'pointer' }}
            value={sortBy}
            onChange={e => setSortBy(e.target.value as SortBy)}
          >
            <option value="deadline">⏰ Deadline</option>
            <option value="priority">🔴 Priority</option>
            <option value="aiScore">⭐ AI Score</option>
            <option value="created">📅 Created</option>
          </select>
        </div>
      </div>

      {/* ── Task List ────────────────────────────────────────────────── */}
      {loading ? (
        <div>{[0,1,2,3].map(i => <ShimmerCard key={i} />)}</div>
      ) : filteredTasks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '56px 24px', background: '#131320', border: '1px solid #1E1E30', borderRadius: 16 }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📭</div>
          <div style={{ fontSize: 17, fontWeight: 700, color: '#E2E8F0', marginBottom: 8 }}>
            {search ? 'No tasks match your search' : `No ${activeTab === 'ALL' ? '' : activeTab.toLowerCase().replace('_', ' ')} tasks`}
          </div>
          <div style={{ fontSize: 13, color: '#6B7280' }}>
            {activeTab === 'ALL' && !search ? 'Click the + button to create your first task!' : 'Try adjusting your filters'}
          </div>
        </div>
      ) : (
        <div>
          {filteredTasks.map(task => (
            <TaskCard
              key={task.id}
              task={task}
              onMarkInProgress={handleMarkInProgress}
              onMarkDone={handleMarkDone}
              onDelete={setDeleteTarget}
              updating={updating}
            />
          ))}
        </div>
      )}

      {/* ── FAB ─────────────────────────────────────────────────────── */}
      <button
        onClick={() => setShowAddModal(true)}
        style={{
          position: 'fixed', bottom: 32, right: 32,
          width: 58, height: 58, borderRadius: '50%',
          background: '#7C3AED', border: 'none', color: 'white',
          fontSize: 26, cursor: 'pointer', boxShadow: '0 0 28px rgba(124,58,237,0.55)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transition: 'all 0.2s', zIndex: 50,
        }}
        onMouseOver={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1.1)'; }}
        onMouseOut={e => { (e.currentTarget as HTMLButtonElement).style.transform = 'scale(1)'; }}
        title="Add Task"
      >
        +
      </button>

      {/* ── Delete Confirm ───────────────────────────────────────────── */}
      {deleteTarget && (
        <DeleteConfirm task={deleteTarget} onConfirm={handleDelete} onCancel={() => setDeleteTarget(null)} />
      )}

      {/* ── Add Task Modal ───────────────────────────────────────────── */}
      {showAddModal && (
        <AddTaskModal onClose={() => setShowAddModal(false)} onSave={fetchTasks} />
      )}
    </div>
  );
}
