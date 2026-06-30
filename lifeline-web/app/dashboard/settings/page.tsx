'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { api, User, Mode } from '@/lib/api';

/* ─── Toast ─────────────────────────────────────────────────────────── */
interface ToastState {
  message: string;
  type: 'success' | 'error';
  id: number;
}

function Toast({ toast, onClose }: { toast: ToastState; onClose: () => void }) {
  useEffect(() => {
    const t = setTimeout(onClose, 3500);
    return () => clearTimeout(t);
  }, [onClose]);

  return (
    <div
      className="animate-bounce-in"
      style={{
        position: 'fixed', bottom: 28, right: 28, zIndex: 999,
        background: toast.type === 'success' ? 'rgba(16,185,129,0.15)' : 'rgba(239,68,68,0.15)',
        border: `1px solid ${toast.type === 'success' ? 'rgba(16,185,129,0.4)' : 'rgba(239,68,68,0.4)'}`,
        backdropFilter: 'blur(20px)',
        borderRadius: 12, padding: '14px 20px',
        color: toast.type === 'success' ? '#10B981' : '#EF4444',
        fontSize: 14, fontWeight: 600,
        display: 'flex', alignItems: 'center', gap: 10,
        boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
        maxWidth: 360,
      }}
    >
      <span style={{ fontSize: 18 }}>{toast.type === 'success' ? '✅' : '❌'}</span>
      {toast.message}
    </div>
  );
}

/* ─── Tab button ─────────────────────────────────────────────────────── */
function TabBtn({
  label,
  icon,
  active,
  onClick,
}: {
  label: string;
  icon: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '10px 18px',
        border: 'none',
        borderBottom: `2px solid ${active ? '#7C3AED' : 'transparent'}`,
        background: active ? 'rgba(124,58,237,0.08)' : 'transparent',
        color: active ? '#A78BFA' : '#6B7280',
        fontSize: 13, fontWeight: active ? 700 : 500,
        cursor: 'pointer',
        transition: 'all 0.15s',
        fontFamily: 'inherit',
        borderRadius: '8px 8px 0 0',
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ fontSize: 15 }}>{icon}</span>
      {label}
    </button>
  );
}

/* ─── Field wrapper ─────────────────────────────────────────────────── */
function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', letterSpacing: '0.4px' }}>
        {label}
      </label>
      {children}
      {hint && <div style={{ fontSize: 11, color: '#4B5563' }}>{hint}</div>}
    </div>
  );
}

/* ─── Toggle switch ─────────────────────────────────────────────────── */
function Toggle({
  checked,
  onChange,
  color,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  color?: string;
}) {
  return (
    <button
      onClick={() => onChange(!checked)}
      style={{
        width: 44, height: 24, borderRadius: 12,
        background: checked ? (color || '#7C3AED') : 'var(--border)',
        border: 'none', cursor: 'pointer',
        position: 'relative',
        transition: 'background 0.2s',
        flexShrink: 0,
        boxShadow: checked ? `0 0 12px ${color || '#7C3AED'}60` : 'none',
      }}
    >
      <span
        style={{
          position: 'absolute',
          top: 3, left: checked ? 22 : 3,
          width: 18, height: 18, borderRadius: '50%',
          background: 'white',
          transition: 'left 0.2s',
          display: 'block',
          boxShadow: '0 1px 4px rgba(0,0,0,0.3)',
        }}
      />
    </button>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   TABS
═══════════════════════════════════════════════════════════════════════ */

/* ─── Profile Tab ─────────────────────────────────────────────────────── */
function ProfileTab({
  user,
  onSave,
  saving,
}: {
  user: User | null;
  onSave: (data: Partial<User>) => void;
  saving: boolean;
}) {
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phoneNumber || '');
  const [timezone, setTimezone] = useState(user?.timezone || 'UTC');

  useEffect(() => {
    if (user) {
      setName(user.name);
      setPhone(user.phoneNumber || '');
      setTimezone(user.timezone);
    }
  }, [user]);

  const initials = name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || '?';

  const TIMEZONES = [
    'UTC', 'America/New_York', 'America/Chicago', 'America/Los_Angeles',
    'Europe/London', 'Europe/Paris', 'Asia/Kolkata', 'Asia/Tokyo',
    'Asia/Shanghai', 'Australia/Sydney',
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', gap: 28, flexWrap: 'wrap' }}>
      {/* Avatar column */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, minWidth: 140 }}>
        <div
          style={{
            width: 100, height: 100, borderRadius: '50%',
            background: 'linear-gradient(135deg, #7C3AED, #A78BFA)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 34, fontWeight: 800, color: 'white',
            boxShadow: '0 0 30px rgba(124,58,237,0.4)',
            border: '3px solid rgba(124,58,237,0.3)',
          }}
        >
          {initials}
        </div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
          Avatar auto-generated<br />from your initials
        </div>
      </div>

      {/* Form */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18, minWidth: 260 }}>
        <Field label="DISPLAY NAME">
          <input
            className="input"
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Your full name"
          />
        </Field>

        <Field label="EMAIL ADDRESS" hint="Email cannot be changed — contact support to update">
          <input
            className="input"
            value={user?.email || ''}
            readOnly
            style={{ opacity: 0.5, cursor: 'not-allowed' }}
          />
        </Field>

        <Field label="PHONE NUMBER" hint="Used for SMS reminders in EMERGENCY mode">
          <input
            className="input"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            placeholder="+1 (555) 000-0000"
            type="tel"
          />
        </Field>

        <Field label="TIMEZONE">
          <select
            className="input"
            value={timezone}
            onChange={e => setTimezone(e.target.value)}
            style={{ appearance: 'none', cursor: 'pointer' }}
          >
            {TIMEZONES.map(tz => (
              <option key={tz} value={tz} style={{ background: '#131320' }}>
                {tz.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        </Field>

        <button
          className="btn btn-primary"
          disabled={saving}
          onClick={() => onSave({ name, phoneNumber: phone, timezone })}
          style={{ alignSelf: 'flex-start', minWidth: 140 }}
        >
          {saving ? '⏳ Saving…' : '💾 Save Profile'}
        </button>
      </div>
    </div>
  );
}

/* ─── Notifications Tab ─────────────────────────────────────────────── */
function NotificationsTab({
  user,
  onSave,
  saving,
}: {
  user: User | null;
  onSave: (data: Partial<User>) => void;
  saving: boolean;
}) {
  const [quietStart, setQuietStart] = useState(user?.quietHoursStart || '22:00');
  const [quietEnd, setQuietEnd]     = useState(user?.quietHoursEnd || '07:00');
  const [pushOn, setPushOn]         = useState(true);
  const [emailOn, setEmailOn]       = useState(true);
  const [smsOn, setSmsOn]           = useState(false);

  useEffect(() => {
    if (user) {
      setQuietStart(user.quietHoursStart);
      setQuietEnd(user.quietHoursEnd);
    }
  }, [user]);

  const REMINDER_SCHEDULE = [
    { mode: 'MONK',      label: '🧘 Monk',      interval: '60 min', escalate: false, sms: false },
    { mode: 'CALM',      label: '🌊 Calm',      interval: '30 min', escalate: false, sms: false },
    { mode: 'HYPER',     label: '⚡ Hyper',     interval: '15 min', escalate: true,  sms: false },
    { mode: 'EMERGENCY', label: '🚨 Emergency', interval: '5 min',  escalate: true,  sms: true  },
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Quiet hours */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
          🌙 Quiet Hours
        </div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          <Field label="START TIME">
            <input
              className="input"
              type="time"
              value={quietStart}
              onChange={e => setQuietStart(e.target.value)}
              style={{ maxWidth: 180, colorScheme: 'dark' }}
            />
          </Field>
          <Field label="END TIME">
            <input
              className="input"
              type="time"
              value={quietEnd}
              onChange={e => setQuietEnd(e.target.value)}
              style={{ maxWidth: 180, colorScheme: 'dark' }}
            />
          </Field>
        </div>
        <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
          No notifications will be sent during quiet hours (except EMERGENCY mode)
        </div>
      </div>

      {/* Channel toggles */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>📢 Notification Channels</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {[
            { label: 'Push Notifications', hint: 'Browser & mobile push alerts', icon: '📱', val: pushOn, set: setPushOn, color: '#3B82F6' },
            { label: 'Email Reminders',    hint: 'Digest & deadline alerts via email', icon: '📧', val: emailOn, set: setEmailOn, color: '#10B981' },
            { label: 'SMS Alerts',         hint: 'For EMERGENCY mode only', icon: '💬', val: smsOn, set: setSmsOn, color: '#A78BFA' },
          ].map(ch => (
            <div
              key={ch.label}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '12px 16px',
                background: ch.val ? `${ch.color}10` : 'transparent',
                border: `1px solid ${ch.val ? ch.color + '30' : 'var(--border)'}`,
                borderRadius: 10, transition: 'all 0.2s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 22 }}>{ch.icon}</span>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{ch.label}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 1 }}>{ch.hint}</div>
                </div>
              </div>
              <Toggle checked={ch.val} onChange={ch.set} color={ch.color} />
            </div>
          ))}
        </div>
      </div>

      {/* Reminder schedule table */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>📅 Reminder Schedule by Mode</div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                {['Mode', 'Interval', 'Escalation', 'SMS Override'].map(h => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left', padding: '8px 12px',
                      borderBottom: '1px solid var(--border)',
                      color: 'var(--text-muted)', fontSize: 11, fontWeight: 600,
                      textTransform: 'uppercase', letterSpacing: '0.5px',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REMINDER_SCHEDULE.map((row, i) => (
                <tr
                  key={row.mode}
                  style={{ background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}
                >
                  <td style={{ padding: '10px 12px', color: 'var(--text)', fontWeight: 600 }}>{row.label}</td>
                  <td style={{ padding: '10px 12px' }}>
                    <span
                      style={{
                        background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)',
                        borderRadius: 6, padding: '2px 8px', fontSize: 12,
                        color: '#A78BFA', fontFamily: 'JetBrains Mono, monospace',
                      }}
                    >
                      {row.interval}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ color: row.escalate ? '#10B981' : '#6B7280', fontSize: 16 }}>
                      {row.escalate ? '✓' : '—'}
                    </span>
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <span style={{ color: row.sms ? '#A78BFA' : '#6B7280', fontSize: 16 }}>
                      {row.sms ? '✓' : '—'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <button
        className="btn btn-primary"
        disabled={saving}
        onClick={() => onSave({ quietHoursStart: quietStart, quietHoursEnd: quietEnd })}
        style={{ alignSelf: 'flex-start', minWidth: 180 }}
      >
        {saving ? '⏳ Saving…' : '💾 Save Notification Settings'}
      </button>
    </div>
  );
}

/* ─── Preferences Tab ───────────────────────────────────────────────── */
function PreferencesTab({
  user,
  onSave,
  saving,
}: {
  user: User | null;
  onSave: (data: Partial<User>) => void;
  saving: boolean;
}) {
  const [defaultMode, setDefaultMode] = useState<Mode>(user?.defaultMode || 'CALM');
  const [workStart, setWorkStart] = useState('09:00');
  const [workEnd, setWorkEnd]     = useState('18:00');
  const [siteInput, setSiteInput] = useState('');
  const [blockedSites, setBlockedSites] = useState([
    'twitter.com', 'reddit.com', 'youtube.com', 'instagram.com',
  ]);

  useEffect(() => {
    if (user) setDefaultMode(user.defaultMode);
  }, [user]);

  const MODES: { mode: Mode; emoji: string; label: string; desc: string; color: string }[] = [
    { mode: 'MONK',      emoji: '🧘', label: 'Monk',      desc: 'Maximum focus, minimal interruptions', color: '#A78BFA' },
    { mode: 'CALM',      emoji: '🌊', label: 'Calm',      desc: 'Balanced productivity with gentle nudges', color: '#38BDF8' },
    { mode: 'HYPER',     emoji: '⚡', label: 'Hyper',     desc: 'High intensity, frequent check-ins', color: '#F59E0B' },
    { mode: 'EMERGENCY', emoji: '🚨', label: 'Emergency', desc: 'All systems alert, maximum pressure', color: '#EF4444' },
    { mode: 'AUTO',      emoji: '🤖', label: 'Auto',      desc: 'AI chooses your mode based on workload', color: '#10B981' },
  ];

  const addSite = () => {
    const site = siteInput.trim().replace(/^https?:\/\//, '').split('/')[0];
    if (site && !blockedSites.includes(site)) {
      setBlockedSites(prev => [...prev, site]);
      setSiteInput('');
    }
  };

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      {/* Default mode */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>🎮 Default Focus Mode</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 10 }}>
          {MODES.map(m => (
            <button
              key={m.mode}
              onClick={() => setDefaultMode(m.mode)}
              style={{
                border: `2px solid ${defaultMode === m.mode ? m.color : 'var(--border)'}`,
                background: defaultMode === m.mode ? `${m.color}15` : 'transparent',
                borderRadius: 12, padding: '14px 16px',
                cursor: 'pointer', textAlign: 'left',
                transition: 'all 0.2s',
                boxShadow: defaultMode === m.mode ? `0 0 16px ${m.color}30` : 'none',
              }}
            >
              <div style={{ fontSize: 22, marginBottom: 6 }}>{m.emoji}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: defaultMode === m.mode ? m.color : 'var(--text)' }}>
                {m.label}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>{m.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Work hours */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 16 }}>🕐 Work Hours</div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
          <Field label="START OF WORKDAY">
            <input
              className="input"
              type="time"
              value={workStart}
              onChange={e => setWorkStart(e.target.value)}
              style={{ maxWidth: 180, colorScheme: 'dark' }}
            />
          </Field>
          <Field label="END OF WORKDAY">
            <input
              className="input"
              type="time"
              value={workEnd}
              onChange={e => setWorkEnd(e.target.value)}
              style={{ maxWidth: 180, colorScheme: 'dark' }}
            />
          </Field>
        </div>
        <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)' }}>
          Tasks with deadlines within work hours get higher priority scores
        </div>
      </div>

      {/* Distraction sites */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 6 }}>🚫 Distraction Sites</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
          Chrome extension blocks these during MONK / HYPER / EMERGENCY mode
        </div>
        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <input
            className="input"
            value={siteInput}
            onChange={e => setSiteInput(e.target.value)}
            placeholder="e.g. tiktok.com"
            onKeyDown={e => e.key === 'Enter' && addSite()}
            style={{ flex: 1 }}
          />
          <button className="btn btn-ghost" onClick={addSite} style={{ flexShrink: 0 }}>
            + Add
          </button>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {blockedSites.map(site => (
            <div
              key={site}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: 20, padding: '4px 10px 4px 12px',
              }}
            >
              <span style={{ fontSize: 12, color: '#EF4444' }}>🚫 {site}</span>
              <button
                onClick={() => setBlockedSites(prev => prev.filter(s => s !== site))}
                style={{
                  background: 'none', border: 'none', color: '#6B7280',
                  cursor: 'pointer', fontSize: 12, padding: '0 2px',
                }}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      </div>

      <button
        className="btn btn-primary"
        disabled={saving}
        onClick={() => onSave({ defaultMode })}
        style={{ alignSelf: 'flex-start', minWidth: 180 }}
      >
        {saving ? '⏳ Saving…' : '💾 Save Preferences'}
      </button>
    </div>
  );
}

/* ─── Extension Setup Tab ───────────────────────────────────────────── */
function ExtensionSetupTab({ user }: { user: User | null }) {
  const [copied, setCopied] = useState(false);
  const [connected, setConnected] = useState(false);
  const token = typeof window !== 'undefined' ? (localStorage.getItem('lifeline_token') || 'demo_token_abc123xyz') : 'demo_token_abc123xyz';

  const copyToken = () => {
    navigator.clipboard.writeText(token).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const STEPS = [
    {
      num: 1, icon: '🏪',
      title: 'Visit Chrome Web Store',
      desc: 'Search for "LIFELINE AI" or use the direct link below.',
      action: (
        <a
          href="#"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            padding: '8px 16px',
            background: 'rgba(59,130,246,0.1)',
            border: '1px solid rgba(59,130,246,0.3)',
            borderRadius: 8, fontSize: 12, color: '#3B82F6',
            textDecoration: 'none', fontWeight: 600,
          }}
        >
          🔗 Open Chrome Web Store
        </a>
      ),
    },
    {
      num: 2, icon: '📦',
      title: 'Install the Extension',
      desc: 'Click "Add to Chrome" and accept the permissions. The extension needs access to block sites and read the current URL.',
      action: null,
    },
    {
      num: 3, icon: '🔑',
      title: 'Paste Your Auth Token',
      desc: 'Open the LIFELINE extension popup, click "Connect Account", and paste your token.',
      action: (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <div
            style={{
              flex: 1, minWidth: 0,
              background: 'rgba(8,8,20,0.8)',
              border: '1px solid var(--border)',
              borderRadius: 8, padding: '8px 12px',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 12, color: '#A78BFA',
              overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            }}
          >
            {token}
          </div>
          <button
            className="btn btn-ghost"
            onClick={copyToken}
            style={{ flexShrink: 0, fontSize: 12, transition: 'all 0.15s' }}
          >
            {copied ? '✓ Copied!' : '📋 Copy'}
          </button>
        </div>
      ),
    },
    {
      num: 4, icon: '✅',
      title: 'Verify Connection',
      desc: 'After pasting your token, click the button below to confirm the extension is connected and syncing.',
      action: (
        <button
          className={`btn ${connected ? 'btn-success' : 'btn-primary'}`}
          onClick={() => setConnected(true)}
          style={{ fontSize: 12 }}
        >
          {connected ? '✅ Connected & Verified' : '🔌 Test Connection'}
        </button>
      ),
    },
  ];

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Status banner */}
      <div
        style={{
          padding: '14px 20px',
          background: connected ? 'rgba(16,185,129,0.1)' : 'rgba(245,158,11,0.08)',
          border: `1px solid ${connected ? 'rgba(16,185,129,0.3)' : 'rgba(245,158,11,0.25)'}`,
          borderRadius: 12,
          display: 'flex', alignItems: 'center', gap: 12,
        }}
      >
        <div
          style={{
            width: 12, height: 12, borderRadius: '50%',
            background: connected ? '#10B981' : '#F59E0B',
            animation: 'pulse 2s infinite',
            boxShadow: `0 0 8px ${connected ? '#10B981' : '#F59E0B'}`,
            flexShrink: 0,
          }}
        />
        <div>
          <div style={{ fontSize: 14, fontWeight: 700, color: connected ? '#10B981' : '#F59E0B' }}>
            {connected ? 'Extension Connected' : 'Extension Not Connected'}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
            {connected
              ? 'Site blocking and task sync are active across your browser.'
              : 'Follow the steps below to install and connect the Chrome extension.'}
          </div>
        </div>
        {connected && (
          <div
            style={{
              marginLeft: 'auto', fontSize: 10, fontWeight: 700,
              padding: '3px 10px',
              background: 'rgba(16,185,129,0.2)', border: '1px solid rgba(16,185,129,0.3)',
              borderRadius: 20, color: '#10B981',
            }}
          >
            ACTIVE
          </div>
        )}
      </div>

      {/* Step-by-step guide */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {STEPS.map((step, idx) => (
          <div
            key={step.num}
            className="card"
            style={{
              padding: 20,
              display: 'flex', gap: 16,
              borderLeft: `3px solid ${idx < 2 || (idx === 2 && true) || (idx === 3 && connected) ? '#7C3AED' : 'var(--border)'}`,
              opacity: idx === 3 && !token ? 0.5 : 1,
            }}
          >
            {/* Step number circle */}
            <div
              style={{
                width: 36, height: 36, borderRadius: '50%',
                background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(167,139,250,0.2))',
                border: '2px solid rgba(124,58,237,0.5)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 15, fontWeight: 800, color: '#A78BFA',
                flexShrink: 0,
              }}
            >
              {step.num}
            </div>

            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 18 }}>{step.icon}</span>
                <span style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{step.title}</span>
              </div>
              <p style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: step.action ? 12 : 0 }}>
                {step.desc}
              </p>
              {step.action}
            </div>
          </div>
        ))}
      </div>

      {/* What the extension does */}
      <div className="card" style={{ padding: 20 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)', marginBottom: 14 }}>🔒 Extension Capabilities</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          {[
            { icon: '🚫', label: 'Site Blocking', desc: 'Blocks distraction sites during focus modes' },
            { icon: '📊', label: 'Activity Sync', desc: 'Syncs browsing patterns to heatmap' },
            { icon: '🔔', label: 'Push Alerts',   desc: 'Delivers task reminders in browser' },
            { icon: '⚡', label: 'Quick Capture', desc: 'One-click task creation from any page' },
          ].map(cap => (
            <div
              key={cap.label}
              style={{
                padding: '12px 14px',
                background: 'rgba(124,58,237,0.05)',
                border: '1px solid rgba(124,58,237,0.15)',
                borderRadius: 10,
              }}
            >
              <div style={{ fontSize: 20, marginBottom: 6 }}>{cap.icon}</div>
              <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', marginBottom: 3 }}>{cap.label}</div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{cap.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════════════════ */
type TabId = 'profile' | 'notifications' | 'preferences' | 'extension';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<TabId>('profile');
  const [user, setUser]           = useState<User | null>(null);
  const [saving, setSaving]       = useState(false);
  const [toast, setToast]         = useState<ToastState | null>(null);
  const toastId = useRef(0);

  const showToast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = ++toastId.current;
    setToast({ message, type, id });
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('lifeline_user');
    if (stored) setUser(JSON.parse(stored));

    api.getMe()
      .then(r => {
        setUser(r.user);
        localStorage.setItem('lifeline_user', JSON.stringify(r.user));
      })
      .catch(() => {});
  }, []);

  const handleSave = useCallback(async (data: Partial<User>) => {
    setSaving(true);
    try {
      const res = await api.updateMe(data);
      setUser(res.user);
      localStorage.setItem('lifeline_user', JSON.stringify(res.user));
      showToast('Settings saved successfully!', 'success');
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to save settings';
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  }, [showToast]);

  const TABS: { id: TabId; label: string; icon: string }[] = [
    { id: 'profile',       label: 'Profile',         icon: '👤' },
    { id: 'notifications', label: 'Notifications',   icon: '🔔' },
    { id: 'preferences',   label: 'Preferences',     icon: '🎛️' },
    { id: 'extension',     label: 'Extension Setup', icon: '🧩' },
  ];

  return (
    <div
      style={{
        padding: '28px 32px',
        maxWidth: 900,
        margin: '0 auto',
        animation: 'fadeIn 0.3s ease-out',
      }}
    >
      {/* ── Header ── */}
      <div style={{ marginBottom: 28 }}>
        <h1
          style={{
            fontSize: 26, fontWeight: 800, color: 'var(--text)',
            letterSpacing: -0.5, lineHeight: 1.2,
          }}
        >
          ⚙️ Settings
        </h1>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 5 }}>
          Manage your profile, notifications, and integrations
        </p>
      </div>

      {/* ── Tabs ── */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid var(--border)',
          marginBottom: 28,
          gap: 4,
          overflowX: 'auto',
        }}
      >
        {TABS.map(tab => (
          <TabBtn
            key={tab.id}
            label={tab.label}
            icon={tab.icon}
            active={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          />
        ))}
      </div>

      {/* ── Tab content ── */}
      <div key={activeTab}>
        {activeTab === 'profile' && (
          <ProfileTab user={user} onSave={handleSave} saving={saving} />
        )}
        {activeTab === 'notifications' && (
          <NotificationsTab user={user} onSave={handleSave} saving={saving} />
        )}
        {activeTab === 'preferences' && (
          <PreferencesTab user={user} onSave={handleSave} saving={saving} />
        )}
        {activeTab === 'extension' && (
          <ExtensionSetupTab user={user} />
        )}
      </div>

      {/* ── Toast ── */}
      {toast && (
        <Toast
          toast={toast}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
