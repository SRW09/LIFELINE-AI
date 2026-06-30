// LIFELINE AI - Popup React App
// React 18, loaded via Babel standalone from CDN

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createRoot } from 'react-dom/client';

const API_URL = 'http://localhost:4000';
const GEMINI_API_KEY = 'YOUR_GEMINI_API_KEY';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// ─── Design tokens ──────────────────────────────────────────────────────────
const T = {
  bg: '#0C0C14',
  sidebar: '#0F0F1A',
  card: '#131320',
  border: '#1E1E30',
  accent: '#7C3AED',
  accentLight: '#A78BFA',
  green: '#10B981',
  red: '#EF4444',
  blue: '#3B82F6',
  amber: '#F59E0B',
  violet: '#A78BFA',
  text: '#ffffff',
  muted: '#9CA3AF',
  subtle: '#6B7280',
};

// ─── Modes config ────────────────────────────────────────────────────────────
const MODES = [
  { id: 'NORMAL',    label: 'Normal',    emoji: '😌', color: T.subtle,  desc: 'No restrictions' },
  { id: 'CALM',      label: 'Calm',      emoji: '🌊', color: T.blue,    desc: 'Gentle reminders' },
  { id: 'HYPER',     label: 'Hyper',     emoji: '⚡', color: T.violet,  desc: 'Block distractions' },
  { id: 'MONK',      label: 'Monk',      emoji: '🧘', color: T.green,   desc: 'Deep focus mode' },
  { id: 'EMERGENCY', label: 'Emergency', emoji: '🚨', color: T.red,     desc: 'Deadline crisis' },
];

// ─── Chrome Storage Helpers ──────────────────────────────────────────────────
const chromeGet = (keys) =>
  new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.get(keys, resolve);
    } else {
      resolve({});
    }
  });

const chromeSet = (data) =>
  new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.sync.set(data, resolve);
    } else {
      resolve();
    }
  });

const sessionGet = (keys) =>
  new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.session.get(keys, (res) => resolve(res));
    } else {
      resolve({});
    }
  });

const sessionSet = (data) =>
  new Promise((resolve) => {
    if (typeof chrome !== 'undefined' && chrome.storage) {
      chrome.storage.session.set(data, resolve);
    } else {
      resolve();
    }
  });

// ─── API Request Wrapper ─────────────────────────────────────────────────────
async function apiRequest(path, options = {}) {
  const { authToken } = await chromeGet(['authToken']);
  const headers = {
    'Content-Type': 'application/json',
    ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(`${API_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(err || `HTTP ${res.status}`);
  }
  return res.json();
}

// ─── Gemini API ─────────────────────────────────────────────────────────────
async function extractTaskWithGemini(text) {
  const prompt = `You are a productivity AI. Extract a task from the following text.
Return ONLY a JSON object (no markdown, no explanation) with these fields:
{
  "title": "short task title (max 60 chars)",
  "description": "brief description of what needs to be done",
  "priority": "LOW|MEDIUM|HIGH|CRITICAL",
  "estimatedMinutes": number (estimated minutes to complete, or null),
  "deadline": "ISO date string if mentioned, or null",
  "tags": ["tag1", "tag2"] (relevant tags, max 3)
}

Text to extract from:
"${text}"`;

  const body = {
    contents: [{ parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 512,
    },
  };

  const res = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);
  const data = await res.json();

  const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  // Strip any markdown code fences
  const clean = rawText.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  return JSON.parse(clean);
}

// ─── Inline SVG Icons ────────────────────────────────────────────────────────
const Icons = {
  Dashboard: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
      <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
    </svg>
  ),
  Capture: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5v14M5 12h14"/>
    </svg>
  ),
  Mode: () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/>
    </svg>
  ),
  Logout: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
    </svg>
  ),
  Check: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12"/>
    </svg>
  ),
  Clock: () => (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
    </svg>
  ),
  Star: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  ),
  Zap: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
    </svg>
  ),
  Flame: () => (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none">
      <path d="M12 2c0 6-6 8-6 14a6 6 0 0012 0c0-6-6-8-6-14z"/>
    </svg>
  ),
};

// ─── Reusable Button ─────────────────────────────────────────────────────────
function Btn({ children, onClick, style = {}, disabled = false, variant = 'primary', size = 'md' }) {
  const [hovered, setHovered] = useState(false);

  const baseStyles = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    border: 'none',
    borderRadius: '8px',
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontFamily: 'inherit',
    fontWeight: '600',
    transition: 'all 0.2s ease',
    opacity: disabled ? 0.5 : 1,
    ...(size === 'sm' ? { padding: '6px 12px', fontSize: '12px' } : {}),
    ...(size === 'md' ? { padding: '10px 16px', fontSize: '13px' } : {}),
    ...(size === 'lg' ? { padding: '12px 24px', fontSize: '14px' } : {}),
  };

  const variantStyles = {
    primary: {
      background: hovered ? '#6D28D9' : T.accent,
      color: '#fff',
      boxShadow: hovered ? '0 4px 15px rgba(124,58,237,0.5)' : '0 2px 8px rgba(124,58,237,0.3)',
      transform: hovered ? 'translateY(-1px)' : 'translateY(0)',
    },
    secondary: {
      background: hovered ? T.border : 'transparent',
      color: T.muted,
      border: `1px solid ${T.border}`,
    },
    ghost: {
      background: 'transparent',
      color: hovered ? T.text : T.muted,
    },
    danger: {
      background: hovered ? '#DC2626' : T.red,
      color: '#fff',
      boxShadow: hovered ? '0 4px 15px rgba(239,68,68,0.5)' : 'none',
    },
    success: {
      background: hovered ? '#059669' : T.green,
      color: '#fff',
      boxShadow: hovered ? '0 4px 15px rgba(16,185,129,0.5)' : 'none',
    },
  };

  return (
    <button
      onClick={!disabled ? onClick : undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ ...baseStyles, ...(variantStyles[variant] || variantStyles.primary), ...style }}
    >
      {children}
    </button>
  );
}

// ─── Task Card ───────────────────────────────────────────────────────────────
function TaskCard({ task, onComplete, isActive, onSetActive }) {
  const [completing, setCompleting] = useState(false);
  const priorityColors = { LOW: T.subtle, MEDIUM: T.blue, HIGH: T.amber, CRITICAL: T.red };
  const color = priorityColors[task.priority] || T.subtle;

  const deadline = task.deadline ? new Date(task.deadline) : null;
  const isOverdue = deadline && deadline < new Date();
  const timeLeft = deadline ? deadline - Date.now() : null;

  const formatDeadline = () => {
    if (!deadline) return null;
    const diff = deadline - Date.now();
    if (diff < 0) return 'Overdue!';
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    if (h > 24) return deadline.toLocaleDateString();
    if (h > 0) return `${h}h ${m}m`;
    return `${m}m left`;
  };

  const handleComplete = async (e) => {
    e.stopPropagation();
    setCompleting(true);
    try {
      await onComplete(task.id);
    } catch {}
    setCompleting(false);
  };

  return (
    <div
      onClick={() => onSetActive(task)}
      style={{
        background: isActive ? `${T.accent}18` : T.card,
        border: `1px solid ${isActive ? T.accent : T.border}`,
        borderLeft: `3px solid ${color}`,
        borderRadius: '10px',
        padding: '12px',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        marginBottom: '8px',
        animation: 'fadeIn 0.3s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
        {/* Complete button */}
        <button
          onClick={handleComplete}
          disabled={completing || task.status === 'COMPLETED'}
          style={{
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            border: `2px solid ${task.status === 'COMPLETED' ? T.green : T.border}`,
            background: task.status === 'COMPLETED' ? T.green : 'transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            marginTop: '1px',
            transition: 'all 0.2s ease',
            color: '#fff',
          }}
        >
          {task.status === 'COMPLETED' && <Icons.Check />}
        </button>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{
            color: task.status === 'COMPLETED' ? T.subtle : T.text,
            fontSize: '13px',
            fontWeight: '600',
            textDecoration: task.status === 'COMPLETED' ? 'line-through' : 'none',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {task.title}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
            <span style={{
              fontSize: '10px',
              fontWeight: '700',
              color,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
            }}>
              {task.priority}
            </span>

            {deadline && (
              <span style={{
                display: 'flex',
                alignItems: 'center',
                gap: '3px',
                fontSize: '10px',
                color: isOverdue ? T.red : T.muted,
                fontWeight: isOverdue ? '700' : '400',
              }}>
                <Icons.Clock />
                {formatDeadline()}
              </span>
            )}

            {task.estimatedMinutes && (
              <span style={{ fontSize: '10px', color: T.subtle }}>
                ~{task.estimatedMinutes}m
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Login Screen ────────────────────────────────────────────────────────────
function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleLogin = async () => {
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      }).then(r => {
        if (!r.ok) throw new Error('Login failed');
        return r.json();
      });

      await chromeSet({ authToken: data.token || data.accessToken, userId: data.user?.id || data.userId });
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({ type: 'SET_AUTH', authToken: data.token || data.accessToken, userId: data.user?.id });
      }
      onLogin(data.token || data.accessToken, data.user);
    } catch (err) {
      setError('Login failed. Check your email or backend connection.');
    }
    setLoading(false);
  };

  return (
    <div style={{
      width: '400px',
      minHeight: '300px',
      background: T.bg,
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 32px',
      animation: 'fadeIn 0.4s ease',
    }}>
      {/* Logo */}
      <div style={{
        width: '56px',
        height: '56px',
        background: `linear-gradient(135deg, ${T.accent}, #6D28D9)`,
        borderRadius: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '26px',
        marginBottom: '20px',
        boxShadow: `0 0 30px ${T.accent}66`,
      }}>
        ⚡
      </div>

      <h1 style={{ color: T.text, fontSize: '22px', fontWeight: '800', marginBottom: '4px' }}>
        LIFELINE AI
      </h1>
      <p style={{ color: T.muted, fontSize: '13px', marginBottom: '28px', textAlign: 'center' }}>
        Your AI-powered focus companion
      </p>

      <div style={{ width: '100%' }}>
        <label style={{ color: T.muted, fontSize: '12px', fontWeight: '600', display: 'block', marginBottom: '8px' }}>
          Email Address
        </label>
        <input
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
          placeholder="you@example.com"
          style={{
            width: '100%',
            background: T.card,
            border: `1px solid ${T.border}`,
            borderRadius: '10px',
            padding: '12px 14px',
            color: T.text,
            fontSize: '14px',
            outline: 'none',
            fontFamily: 'inherit',
            marginBottom: error ? '8px' : '16px',
            transition: 'border-color 0.2s ease',
          }}
          onFocus={e => e.target.style.borderColor = T.accent}
          onBlur={e => e.target.style.borderColor = T.border}
          autoFocus
        />
        {error && (
          <div style={{ color: T.red, fontSize: '12px', marginBottom: '12px' }}>{error}</div>
        )}
        <Btn
          onClick={handleLogin}
          disabled={loading || !email.trim()}
          size="lg"
          style={{ width: '100%' }}
        >
          {loading ? (
            <>
              <div style={{ width: '14px', height: '14px', border: '2px solid #ffffff44', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              Signing in...
            </>
          ) : 'Continue →'}
        </Btn>
      </div>

      <p style={{ color: T.subtle, fontSize: '11px', marginTop: '20px', textAlign: 'center' }}>
        Make sure the backend is running at localhost:4000
      </p>
    </div>
  );
}

// ─── Dashboard Tab ───────────────────────────────────────────────────────────
function DashboardTab({ authToken, currentMode, userId }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTask, setActiveTask] = useState(null);
  const [stats, setStats] = useState(null);
  const [elapsedTimer, setElapsedTimer] = useState(null);

  useEffect(() => {
    fetchTasks();
    fetchStats();
    // Get active task from storage
    chromeGet(['activeTaskId']).then(({ activeTaskId }) => {
      if (activeTaskId) {
        // find in tasks after load
      }
    });
  }, []);

  // Timer for active task
  useEffect(() => {
    let interval;
    if (activeTask) {
      const startTime = Date.now();
      interval = setInterval(() => {
        setElapsedTimer(Math.floor((Date.now() - startTime) / 1000));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [activeTask]);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/api/tasks?filter=today');
      setTasks(Array.isArray(data) ? data : data.tasks || []);
    } catch (err) {
      setError('Could not load tasks. Is the backend running?');
    }
    setLoading(false);
  };

  const fetchStats = async () => {
    try {
      const data = await apiRequest('/api/users/stats');
      setStats(data);
    } catch {}
  };

  const handleComplete = async (taskId) => {
    await apiRequest(`/api/tasks/${taskId}/complete`, { method: 'PATCH' });
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: 'COMPLETED' } : t));
    if (activeTask?.id === taskId) {
      setActiveTask(null);
      setElapsedTimer(null);
    }
  };

  const handleSetActive = async (task) => {
    if (activeTask?.id === task.id) {
      setActiveTask(null);
      await chromeSet({ activeTaskId: null });
    } else {
      setActiveTask(task);
      await chromeSet({ activeTaskId: task.id });
      chrome.runtime?.sendMessage({ type: 'SET_ACTIVE_TASK', taskId: task.id });
    }
  };

  const formatTimer = (secs) => {
    if (!secs) return '0:00';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const modeInfo = MODES.find(m => m.id === currentMode) || MODES[0];
  const completed = tasks.filter(t => t.status === 'COMPLETED').length;
  const total = tasks.length;

  return (
    <div style={{ padding: '16px', overflow: 'auto', maxHeight: '420px' }}>
      {/* Mode & Stats Header */}
      <div style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: '12px',
        padding: '14px',
        marginBottom: '16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <div>
          <div style={{ color: T.subtle, fontSize: '10px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
            Active Mode
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '18px' }}>{modeInfo.emoji}</span>
            <span style={{ color: modeInfo.color, fontWeight: '700', fontSize: '14px' }}>{modeInfo.label}</span>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div style={{ color: T.subtle, fontSize: '10px', fontWeight: '600', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '4px' }}>
            Today's Progress
          </div>
          <div style={{ color: T.text, fontWeight: '700', fontSize: '14px' }}>
            {completed}/{total} tasks
          </div>
          {total > 0 && (
            <div style={{ width: '80px', height: '4px', background: T.border, borderRadius: '2px', marginTop: '4px', marginLeft: 'auto' }}>
              <div style={{
                height: '100%',
                width: `${(completed / total) * 100}%`,
                background: `linear-gradient(90deg, ${T.accent}, ${T.green})`,
                borderRadius: '2px',
                transition: 'width 0.5s ease',
              }} />
            </div>
          )}
        </div>
      </div>

      {/* Active Task Timer */}
      {activeTask && (
        <div style={{
          background: `linear-gradient(135deg, ${T.accent}18, ${T.accent}08)`,
          border: `1px solid ${T.accent}44`,
          borderRadius: '12px',
          padding: '12px 14px',
          marginBottom: '16px',
          animation: 'fadeIn 0.3s ease',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ color: T.accentLight, fontSize: '10px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '2px' }}>
                🎯 Active Task
              </div>
              <div style={{ color: T.text, fontSize: '12px', fontWeight: '600', maxWidth: '200px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeTask.title}
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: T.accentLight, fontSize: '20px', fontWeight: '800', fontVariantNumeric: 'tabular-nums' }}>
                {formatTimer(elapsedTimer)}
              </div>
              <div style={{ color: T.subtle, fontSize: '10px' }}>elapsed</div>
            </div>
          </div>
        </div>
      )}

      {/* Tasks List */}
      <div style={{ marginBottom: '8px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ color: T.muted, fontSize: '12px', fontWeight: '600' }}>Today's Tasks</span>
        <button onClick={fetchTasks} style={{ background: 'none', border: 'none', color: T.accent, fontSize: '11px', cursor: 'pointer', fontFamily: 'inherit', fontWeight: '600' }}>
          Refresh
        </button>
      </div>

      {loading && (
        <div style={{ textAlign: 'center', padding: '30px', color: T.subtle }}>
          <div style={{ width: '24px', height: '24px', border: `2px solid ${T.border}`, borderTopColor: T.accent, borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 8px' }} />
          Loading tasks...
        </div>
      )}

      {error && !loading && (
        <div style={{ background: `${T.red}15`, border: `1px solid ${T.red}33`, borderRadius: '10px', padding: '12px', color: T.red, fontSize: '12px', textAlign: 'center' }}>
          {error}
        </div>
      )}

      {!loading && !error && tasks.length === 0 && (
        <div style={{ textAlign: 'center', padding: '30px', color: T.subtle, fontSize: '13px' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>✅</div>
          No tasks for today. You're all caught up!
        </div>
      )}

      {!loading && tasks.map(task => (
        <TaskCard
          key={task.id}
          task={task}
          onComplete={handleComplete}
          isActive={activeTask?.id === task.id}
          onSetActive={handleSetActive}
        />
      ))}
    </div>
  );
}

// ─── Capture Tab ─────────────────────────────────────────────────────────────
function CaptureTab({ initialText, onCaptureUsed }) {
  const [text, setText] = useState(initialText || '');
  const [extracting, setExtracting] = useState(false);
  const [extracted, setExtracted] = useState(null);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  // Form state for extracted task
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'MEDIUM',
    deadline: '',
    estimatedMinutes: '',
    tags: [],
  });

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      onCaptureUsed?.();
    }
  }, [initialText]);

  const handleExtract = async () => {
    if (!text.trim()) return;
    setExtracting(true);
    setError('');
    try {
      const result = await extractTaskWithGemini(text.trim());
      setExtracted(result);
      setForm({
        title: result.title || '',
        description: result.description || '',
        priority: result.priority || 'MEDIUM',
        deadline: result.deadline ? result.deadline.slice(0, 16) : '',
        estimatedMinutes: result.estimatedMinutes || '',
        tags: result.tags || [],
      });
    } catch (err) {
      setError('Gemini extraction failed. Check your API key or try again.');
    }
    setExtracting(false);
  };

  const handleSave = async () => {
    if (!form.title.trim()) return;
    setSaving(true);
    setError('');
    try {
      await apiRequest('/api/tasks', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title.trim(),
          description: form.description.trim(),
          priority: form.priority,
          deadline: form.deadline ? new Date(form.deadline).toISOString() : null,
          estimatedMinutes: form.estimatedMinutes ? parseInt(form.estimatedMinutes) : null,
          tags: form.tags,
          sourceText: text.trim(),
        }),
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setExtracted(null);
        setText('');
        setForm({ title: '', description: '', priority: 'MEDIUM', deadline: '', estimatedMinutes: '', tags: [] });
      }, 2500);
    } catch (err) {
      setError('Failed to save task. Is the backend running?');
    }
    setSaving(false);
  };

  const inputStyle = {
    width: '100%',
    background: T.card,
    border: `1px solid ${T.border}`,
    borderRadius: '8px',
    padding: '10px 12px',
    color: T.text,
    fontSize: '13px',
    outline: 'none',
    fontFamily: 'inherit',
    transition: 'border-color 0.2s ease',
  };

  const labelStyle = {
    color: T.muted,
    fontSize: '11px',
    fontWeight: '600',
    display: 'block',
    marginBottom: '4px',
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  };

  if (success) {
    return (
      <div style={{ padding: '40px', textAlign: 'center', animation: 'fadeIn 0.3s ease' }}>
        <div style={{ fontSize: '60px', marginBottom: '16px', animation: 'successPop 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)' }}>
          ✅
        </div>
        <div style={{ color: T.green, fontWeight: '700', fontSize: '18px', marginBottom: '8px' }}>
          Task Captured!
        </div>
        <div style={{ color: T.muted, fontSize: '13px' }}>
          "{form.title}" has been saved successfully.
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: '16px', overflow: 'auto', maxHeight: '420px' }}>
      {/* Source text */}
      <div style={{ marginBottom: '14px' }}>
        <label style={labelStyle}>Source Text</label>
        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Paste any text, notes, or task description here..."
          rows={3}
          style={{
            ...inputStyle,
            resize: 'vertical',
            minHeight: '70px',
            lineHeight: '1.5',
          }}
          onFocus={e => e.target.style.borderColor = T.accent}
          onBlur={e => e.target.style.borderColor = T.border}
        />
      </div>

      {/* Extract button */}
      {!extracted && (
        <Btn
          onClick={handleExtract}
          disabled={extracting || !text.trim()}
          style={{ width: '100%', marginBottom: '12px' }}
          size="md"
        >
          {extracting ? (
            <>
              <div style={{ width: '13px', height: '13px', border: '2px solid #ffffff44', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
              Extracting with Gemini AI...
            </>
          ) : (
            <>✨ Extract with Gemini AI</>
          )}
        </Btn>
      )}

      {error && (
        <div style={{ background: `${T.red}15`, border: `1px solid ${T.red}33`, borderRadius: '8px', padding: '10px', color: T.red, fontSize: '12px', marginBottom: '12px' }}>
          {error}
        </div>
      )}

      {/* Extracted form */}
      {extracted && (
        <div style={{ animation: 'fadeIn 0.3s ease' }}>
          <div style={{
            background: `${T.green}12`,
            border: `1px solid ${T.green}33`,
            borderRadius: '8px',
            padding: '8px 12px',
            color: T.green,
            fontSize: '11px',
            fontWeight: '600',
            marginBottom: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
          }}>
            ✨ Gemini AI extracted the following task — review and save!
          </div>

          {/* Title */}
          <div style={{ marginBottom: '12px' }}>
            <label style={labelStyle}>Task Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              style={inputStyle}
              onFocus={e => e.target.style.borderColor = T.accent}
              onBlur={e => e.target.style.borderColor = T.border}
            />
          </div>

          {/* Description */}
          <div style={{ marginBottom: '12px' }}>
            <label style={labelStyle}>Description</label>
            <textarea
              value={form.description}
              onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={2}
              style={{ ...inputStyle, resize: 'vertical' }}
              onFocus={e => e.target.style.borderColor = T.accent}
              onBlur={e => e.target.style.borderColor = T.border}
            />
          </div>

          {/* Priority & Estimated */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
            <div>
              <label style={labelStyle}>Priority</label>
              <select
                value={form.priority}
                onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}
                style={{ ...inputStyle, cursor: 'pointer' }}
                onFocus={e => e.target.style.borderColor = T.accent}
                onBlur={e => e.target.style.borderColor = T.border}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div>
              <label style={labelStyle}>Est. Minutes</label>
              <input
                type="number"
                value={form.estimatedMinutes}
                onChange={e => setForm(f => ({ ...f, estimatedMinutes: e.target.value }))}
                placeholder="e.g. 30"
                style={inputStyle}
                min="1"
                onFocus={e => e.target.style.borderColor = T.accent}
                onBlur={e => e.target.style.borderColor = T.border}
              />
            </div>
          </div>

          {/* Deadline */}
          <div style={{ marginBottom: '14px' }}>
            <label style={labelStyle}>Deadline</label>
            <input
              type="datetime-local"
              value={form.deadline}
              onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
              style={{ ...inputStyle, colorScheme: 'dark' }}
              onFocus={e => e.target.style.borderColor = T.accent}
              onBlur={e => e.target.style.borderColor = T.border}
            />
          </div>

          {/* Tags */}
          {form.tags.length > 0 && (
            <div style={{ marginBottom: '14px' }}>
              <label style={labelStyle}>Tags</label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {form.tags.map(tag => (
                  <span key={tag} style={{
                    background: `${T.accent}20`,
                    color: T.accentLight,
                    border: `1px solid ${T.accent}44`,
                    borderRadius: '999px',
                    padding: '3px 10px',
                    fontSize: '11px',
                    fontWeight: '600',
                  }}>
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', gap: '8px' }}>
            <Btn
              onClick={handleSave}
              disabled={saving || !form.title.trim()}
              variant="success"
              style={{ flex: 1 }}
            >
              {saving ? (
                <>
                  <div style={{ width: '13px', height: '13px', border: '2px solid #ffffff44', borderTopColor: '#fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                  Saving...
                </>
              ) : '💾 Save Task'}
            </Btn>
            <Btn
              onClick={() => { setExtracted(null); setError(''); }}
              variant="secondary"
              size="md"
            >
              Re-extract
            </Btn>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Mode Selector Tab ───────────────────────────────────────────────────────
function ModeTab({ currentMode, onModeChange }) {
  const [switching, setSwitching] = useState(null);
  const [error, setError] = useState('');

  const handleModeSwitch = async (modeId) => {
    if (modeId === currentMode) return;
    setSwitching(modeId);
    setError('');
    try {
      await apiRequest('/api/users/mode', {
        method: 'PATCH',
        body: JSON.stringify({ mode: modeId }),
      });
      await chromeSet({ currentMode: modeId });
      chrome.runtime?.sendMessage({ type: 'SET_MODE', mode: modeId });
      onModeChange(modeId);
    } catch (err) {
      // Even if API fails, update locally
      await chromeSet({ currentMode: modeId });
      chrome.runtime?.sendMessage({ type: 'SET_MODE', mode: modeId });
      onModeChange(modeId);
    }
    setSwitching(null);
  };

  return (
    <div style={{ padding: '16px', overflow: 'auto', maxHeight: '420px' }}>
      <div style={{ color: T.muted, fontSize: '12px', marginBottom: '16px', lineHeight: '1.5' }}>
        Choose how LIFELINE AI responds when you visit distraction sites.
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {MODES.map(mode => {
          const isActive = currentMode === mode.id;
          const isLoading = switching === mode.id;

          return (
            <div
              key={mode.id}
              onClick={() => !isLoading && handleModeSwitch(mode.id)}
              style={{
                background: isActive ? `${mode.color}15` : T.card,
                border: `2px solid ${isActive ? mode.color : T.border}`,
                borderRadius: '12px',
                padding: '14px 16px',
                cursor: isLoading ? 'wait' : 'pointer',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Active indicator glow */}
              {isActive && (
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: `radial-gradient(ellipse at left center, ${mode.color}10, transparent 70%)`,
                  pointerEvents: 'none',
                }} />
              )}

              {/* Emoji */}
              <div style={{
                width: '40px',
                height: '40px',
                background: `${mode.color}20`,
                borderRadius: '10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '20px',
                flexShrink: 0,
                border: `1px solid ${mode.color}33`,
              }}>
                {isLoading ? (
                  <div style={{ width: '16px', height: '16px', border: `2px solid ${mode.color}44`, borderTopColor: mode.color, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
                ) : mode.emoji}
              </div>

              {/* Text */}
              <div style={{ flex: 1 }}>
                <div style={{ color: isActive ? mode.color : T.text, fontWeight: '700', fontSize: '14px', marginBottom: '2px' }}>
                  {mode.label} Mode
                </div>
                <div style={{ color: T.subtle, fontSize: '11px' }}>{mode.desc}</div>
              </div>

              {/* Active check */}
              {isActive && (
                <div style={{
                  width: '22px',
                  height: '22px',
                  background: mode.color,
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  flexShrink: 0,
                }}>
                  <Icons.Check />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div style={{ color: T.red, fontSize: '12px', marginTop: '12px', textAlign: 'center' }}>
          {error}
        </div>
      )}

      {/* Mode descriptions */}
      <div style={{
        background: T.card,
        border: `1px solid ${T.border}`,
        borderRadius: '12px',
        padding: '14px',
        marginTop: '16px',
        fontSize: '11px',
        color: T.subtle,
        lineHeight: '1.8',
      }}>
        <div style={{ color: T.muted, fontWeight: '700', marginBottom: '8px', fontSize: '12px' }}>Mode Guide</div>
        <div>😌 <strong style={{ color: T.text }}>Normal</strong> — No intervention, full browsing freedom</div>
        <div>🌊 <strong style={{ color: T.blue }}>Calm</strong> — Top banner reminder with dismiss option</div>
        <div>⚡ <strong style={{ color: T.violet }}>Hyper</strong> — Modal popup, 5-min snooze only</div>
        <div>🧘 <strong style={{ color: T.green }}>Monk</strong> — Redirects to your focus page immediately</div>
        <div>🚨 <strong style={{ color: T.red }}>Emergency</strong> — Full-screen block, cannot be dismissed</div>
      </div>
    </div>
  );
}

// ─── Main App ────────────────────────────────────────────────────────────────
function App() {
  const [authToken, setAuthToken] = useState(null);
  const [user, setUser] = useState(null);
  const [currentMode, setCurrentMode] = useState('CALM');
  const [activeTab, setActiveTab] = useState('dashboard');
  const [pendingCapture, setPendingCapture] = useState('');
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initApp();
  }, []);

  const initApp = async () => {
    setLoading(true);
    const stored = await chromeGet(['authToken', 'userId', 'currentMode']);
    const session = await sessionGet(['pendingCapture']);

    if (stored.authToken) {
      setAuthToken(stored.authToken);
      setCurrentMode(stored.currentMode || 'CALM');

      // Fetch user info
      try {
        const data = await fetch(`${API_URL}/api/users/me`, {
          headers: { Authorization: `Bearer ${stored.authToken}` },
        }).then(r => r.ok ? r.json() : null);
        if (data) {
          setUser(data);
          setStats({ streak: data.streak || 0, points: data.points || 0 });
        }
      } catch {}

      // Check for pending capture
      if (session.pendingCapture) {
        setPendingCapture(session.pendingCapture);
        setActiveTab('capture');
      }
    }
    setLoading(false);
  };

  const handleLogin = (token, userData) => {
    setAuthToken(token);
    setUser(userData);
  };

  const handleLogout = async () => {
    await chrome.storage?.sync.clear();
    await chrome.storage?.session.clear();
    chrome.runtime?.sendMessage({ type: 'LOGOUT' });
    setAuthToken(null);
    setUser(null);
    setCurrentMode('CALM');
    setStats(null);
  };

  const handleCaptureUsed = async () => {
    await sessionSet({ pendingCapture: null });
    setPendingCapture('');
  };

  if (loading) {
    return (
      <div style={{ width: '400px', height: '200px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: T.bg, flexDirection: 'column', gap: '12px' }}>
        <div style={{ width: '32px', height: '32px', border: `3px solid ${T.border}`, borderTopColor: T.accent, borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
        <div style={{ color: T.subtle, fontSize: '12px' }}>Loading LIFELINE AI...</div>
      </div>
    );
  }

  if (!authToken) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const modeInfo = MODES.find(m => m.id === currentMode) || MODES[0];
  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: <Icons.Dashboard /> },
    { id: 'capture',   label: 'Capture',   icon: <Icons.Capture /> },
    { id: 'mode',      label: 'Mode',      icon: <Icons.Mode /> },
  ];

  return (
    <div style={{ width: '400px', maxHeight: '550px', background: T.bg, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* Header */}
      <div style={{
        background: T.sidebar,
        borderBottom: `1px solid ${T.border}`,
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '32px',
            height: '32px',
            background: `linear-gradient(135deg, ${T.accent}, #6D28D9)`,
            borderRadius: '8px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            boxShadow: `0 0 12px ${T.accent}44`,
          }}>
            ⚡
          </div>
          <div>
            <div style={{ color: T.text, fontWeight: '800', fontSize: '13px', letterSpacing: '-0.01em' }}>
              LIFELINE AI
            </div>
            {user?.name && (
              <div style={{ color: T.subtle, fontSize: '10px', marginTop: '1px' }}>
                {user.name}
              </div>
            )}
          </div>
        </div>

        {/* Mode pill + logout */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{
            background: `${modeInfo.color}18`,
            border: `1px solid ${modeInfo.color}44`,
            borderRadius: '999px',
            padding: '3px 10px',
            fontSize: '11px',
            fontWeight: '700',
            color: modeInfo.color,
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}>
            {modeInfo.emoji} {modeInfo.label}
          </div>
          <button
            onClick={handleLogout}
            title="Logout"
            style={{
              background: 'none',
              border: 'none',
              color: T.subtle,
              cursor: 'pointer',
              padding: '4px',
              borderRadius: '6px',
              display: 'flex',
              alignItems: 'center',
              transition: 'color 0.2s ease',
            }}
            onMouseEnter={e => e.currentTarget.style.color = T.red}
            onMouseLeave={e => e.currentTarget.style.color = T.subtle}
          >
            <Icons.Logout />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        background: T.sidebar,
        borderBottom: `1px solid ${T.border}`,
        flexShrink: 0,
      }}>
        {tabs.map(tab => {
          const isActive = activeTab === tab.id;
          const hasBadge = tab.id === 'capture' && pendingCapture;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                flex: 1,
                background: 'none',
                border: 'none',
                borderBottom: `2px solid ${isActive ? T.accent : 'transparent'}`,
                color: isActive ? T.accent : T.subtle,
                padding: '10px 6px',
                fontSize: '11px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '5px',
                transition: 'all 0.2s ease',
                fontFamily: 'inherit',
                position: 'relative',
              }}
            >
              {tab.icon}
              {tab.label}
              {hasBadge && (
                <div style={{
                  width: '6px',
                  height: '6px',
                  background: T.accent,
                  borderRadius: '50%',
                  position: 'absolute',
                  top: '6px',
                  right: '18px',
                  animation: 'pulse 1.5s ease-in-out infinite',
                }} />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div style={{ flex: 1, overflow: 'hidden' }}>
        {activeTab === 'dashboard' && (
          <DashboardTab authToken={authToken} currentMode={currentMode} userId={user?.id} />
        )}
        {activeTab === 'capture' && (
          <CaptureTab initialText={pendingCapture} onCaptureUsed={handleCaptureUsed} />
        )}
        {activeTab === 'mode' && (
          <ModeTab currentMode={currentMode} onModeChange={setCurrentMode} />
        )}
      </div>

      {/* Footer — Streaks & Points */}
      <div style={{
        background: T.sidebar,
        borderTop: `1px solid ${T.border}`,
        padding: '10px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Streak */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: T.amber, fontSize: '12px', fontWeight: '700' }}>
            <Icons.Flame />
            <span>{stats?.streak ?? 0} day streak</span>
          </div>
          {/* Points */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: T.accentLight, fontSize: '12px', fontWeight: '700' }}>
            <Icons.Star />
            <span>{stats?.points ?? 0} pts</span>
          </div>
        </div>
        <div style={{ color: T.subtle, fontSize: '10px' }}>
          v1.0.0
        </div>
      </div>
    </div>
  );
}

// ─── Render ──────────────────────────────────────────────────────────────────
const root = createRoot(document.getElementById('root'));
root.render(<App />);
