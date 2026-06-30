'use client';

import { useEffect, useState, useMemo } from 'react';
import { api, Analytics } from '@/lib/api';

/* ─── Shimmer skeleton ──────────────────────────────────────────────── */
function Shimmer({ style }: { style?: React.CSSProperties }) {
  return (
    <div
      className="shimmer"
      style={{ borderRadius: 8, ...style }}
    />
  );
}

/* ─── Stat card ─────────────────────────────────────────────────────── */
function StatCard({
  label,
  value,
  icon,
  color,
  loading,
  suffix,
  extra,
}: {
  label: string;
  value: string | number;
  icon: string;
  color: string;
  loading: boolean;
  suffix?: string;
  extra?: React.ReactNode;
}) {
  return (
    <div
      className="card"
      style={{
        padding: '20px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        flex: 1,
        minWidth: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
          {label}
        </span>
        <span style={{ fontSize: 20 }}>{icon}</span>
      </div>
      {loading ? (
        <Shimmer style={{ height: 36, width: '60%' }} />
      ) : (
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
          <span style={{ fontSize: 32, fontWeight: 800, color, lineHeight: 1 }}>
            {value}
          </span>
          {suffix && (
            <span style={{ fontSize: 14, color: 'var(--text-muted)', fontWeight: 600 }}>{suffix}</span>
          )}
        </div>
      )}
      {extra}
    </div>
  );
}

/* ─── Productivity Heatmap ──────────────────────────────────────────── */
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, i) => i);

function Heatmap({ data, loading }: { data: Record<string, number>; loading: boolean }) {
  const maxVal = useMemo(() => {
    const vals = Object.values(data);
    return vals.length ? Math.max(...vals, 1) : 1;
  }, [data]);

  return (
    <div className="card" style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Productivity Heatmap</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>Activity intensity — Day × Hour</div>
      </div>

      {loading ? (
        <Shimmer style={{ height: 160 }} />
      ) : (
        <div style={{ overflowX: 'auto' }}>
          {/* Hour labels */}
          <div style={{ display: 'flex', gap: 2, marginLeft: 40, marginBottom: 4 }}>
            {HOURS.map(h => (
              <div
                key={h}
                style={{
                  width: 20, fontSize: 8, color: 'var(--text-muted)',
                  textAlign: 'center', flexShrink: 0,
                  display: h % 3 === 0 ? 'block' : 'block',
                  visibility: h % 3 === 0 ? 'visible' : 'hidden',
                }}
              >
                {h}h
              </div>
            ))}
          </div>

          {/* Grid */}
          {DAYS.map((day, di) => (
            <div key={day} style={{ display: 'flex', alignItems: 'center', gap: 2, marginBottom: 2 }}>
              <div style={{ width: 36, fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, flexShrink: 0 }}>
                {day}
              </div>
              {HOURS.map(h => {
                const key = `${di}-${h}`;
                const val = data[key] || 0;
                const intensity = val / maxVal;
                return (
                  <div
                    key={h}
                    className="tooltip"
                    data-tip={`${day} ${h}:00 — ${val} tasks`}
                    style={{
                      width: 20,
                      height: 14,
                      borderRadius: 3,
                      flexShrink: 0,
                      background: intensity > 0
                        ? `rgba(124, 58, 237, ${0.15 + intensity * 0.85})`
                        : 'var(--border)',
                      border: `1px solid rgba(124,58,237,${intensity * 0.4})`,
                      cursor: 'default',
                      transition: 'transform 0.1s',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.transform = 'scale(1.4)')}
                    onMouseLeave={e => (e.currentTarget.style.transform = 'scale(1)')}
                  />
                );
              })}
            </div>
          ))}

          {/* Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 12, justifyContent: 'flex-end' }}>
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>Less</span>
            {[0.1, 0.3, 0.55, 0.75, 1].map(v => (
              <div
                key={v}
                style={{
                  width: 14, height: 14, borderRadius: 3,
                  background: `rgba(124,58,237,${0.15 + v * 0.85})`,
                }}
              />
            ))}
            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>More</span>
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── Daily Trend Line Chart ────────────────────────────────────────── */
function TrendChart({
  data,
  loading,
}: {
  data: Array<{ date: string; completed: number; created: number }>;
  loading: boolean;
}) {
  const W = 560, H = 160, PAD = { top: 12, right: 16, bottom: 30, left: 36 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const pts = data.slice(-14);
  const maxY = Math.max(...pts.map(d => Math.max(d.completed, d.created)), 1);

  const xOf = (i: number) => PAD.left + (i / (pts.length - 1 || 1)) * innerW;
  const yOf = (v: number) => PAD.top + innerH - (v / maxY) * innerH;

  const polyline = (key: 'completed' | 'created') =>
    pts.map((d, i) => `${xOf(i)},${yOf(d[key])}`).join(' ');

  const areaPath = (key: 'completed' | 'created') => {
    if (!pts.length) return '';
    const points = pts.map((d, i) => `${xOf(i)},${yOf(d[key])}`).join(' L ');
    return `M ${xOf(0)},${yOf(pts[0][key])} L ${points} L ${xOf(pts.length - 1)},${PAD.top + innerH} L ${xOf(0)},${PAD.top + innerH} Z`;
  };

  return (
    <div className="card" style={{ padding: 24, flex: 1 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Daily Trend</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>Last 14 days — tasks created vs completed</div>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 3, borderRadius: 2, background: '#10B981' }} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Completed</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 3, borderRadius: 2, background: '#A78BFA' }} />
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Created</span>
          </div>
        </div>
      </div>

      {loading ? (
        <Shimmer style={{ height: H }} />
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <svg width={W} height={H} style={{ display: 'block', maxWidth: '100%' }}>
            <defs>
              <linearGradient id="gradGreen" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </linearGradient>
              <linearGradient id="gradViolet" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#A78BFA" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map(t => {
              const y = PAD.top + innerH * (1 - t);
              return (
                <g key={t}>
                  <line x1={PAD.left} y1={y} x2={PAD.left + innerW} y2={y} stroke="#1E1E30" strokeDasharray="4 4" />
                  <text x={PAD.left - 6} y={y + 4} fill="#6B7280" fontSize={9} textAnchor="end">
                    {Math.round(maxY * t)}
                  </text>
                </g>
              );
            })}

            {/* X labels */}
            {pts.map((d, i) => {
              if (i % 2 !== 0 && i !== pts.length - 1) return null;
              const label = new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
              return (
                <text key={i} x={xOf(i)} y={H - 6} fill="#6B7280" fontSize={9} textAnchor="middle">
                  {label}
                </text>
              );
            })}

            {/* Area fills */}
            {pts.length > 1 && (
              <>
                <path d={areaPath('completed')} fill="url(#gradGreen)" />
                <path d={areaPath('created')} fill="url(#gradViolet)" />
              </>
            )}

            {/* Lines */}
            {pts.length > 1 && (
              <>
                <polyline points={polyline('completed')} fill="none" stroke="#10B981" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
                <polyline points={polyline('created')} fill="none" stroke="#A78BFA" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
              </>
            )}

            {/* Dots */}
            {pts.map((d, i) => (
              <g key={i}>
                <circle cx={xOf(i)} cy={yOf(d.completed)} r={3} fill="#10B981" />
                <circle cx={xOf(i)} cy={yOf(d.created)} r={3} fill="#A78BFA" />
              </g>
            ))}
          </svg>
        </div>
      )}
    </div>
  );
}

/* ─── Priority Breakdown ────────────────────────────────────────────── */
const PRIORITY_META = [
  { key: 'CRITICAL', label: 'Critical', color: '#EF4444', bg: 'rgba(239,68,68,0.12)', icon: '🔴' },
  { key: 'HIGH',     label: 'High',     color: '#F97316', bg: 'rgba(249,115,22,0.12)', icon: '🟠' },
  { key: 'MEDIUM',   label: 'Medium',   color: '#F59E0B', bg: 'rgba(245,158,11,0.12)', icon: '🟡' },
  { key: 'LOW',      label: 'Low',      color: '#6B7280', bg: 'rgba(107,114,128,0.12)', icon: '⚪' },
] as const;

function PriorityBreakdown({
  data,
  loading,
}: {
  data: { CRITICAL: number; HIGH: number; MEDIUM: number; LOW: number };
  loading: boolean;
}) {
  const total = data.CRITICAL + data.HIGH + data.MEDIUM + data.LOW || 1;

  return (
    <div className="card" style={{ padding: 24, flex: 1 }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Priority Breakdown</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>Task distribution by priority level</div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[1, 2, 3, 4].map(i => <Shimmer key={i} style={{ height: 42 }} />)}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {PRIORITY_META.map(({ key, label, color, bg, icon }) => {
            const count = data[key];
            const pct = (count / total) * 100;
            return (
              <div key={key}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 14 }}>{icon}</span>
                    <span style={{ fontSize: 13, fontWeight: 600, color }}>{label}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{pct.toFixed(0)}%</span>
                    <span
                      style={{
                        fontSize: 13, fontWeight: 700, color,
                        background: bg, border: `1px solid ${color}30`,
                        borderRadius: 6, padding: '2px 8px',
                        fontFamily: 'JetBrains Mono, monospace',
                      }}
                    >
                      {count}
                    </span>
                  </div>
                </div>
                <div style={{ height: 8, background: 'var(--border)', borderRadius: 4, overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${pct}%`,
                      background: color,
                      borderRadius: 4,
                      transition: 'width 0.8s ease',
                      boxShadow: `0 0 8px ${color}60`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ─── Re-engagement Stats ───────────────────────────────────────────── */
function ReEngagementStats({
  data,
  loading,
}: {
  data: { total: number; acknowledged: number; ignored: number; snoozed: number };
  loading: boolean;
}) {
  const channels = [
    { label: 'Push Notifications', emoji: '📱', ack: 72, color: '#3B82F6' },
    { label: 'Email Reminders',    emoji: '📧', ack: 48, color: '#10B981' },
    { label: 'SMS Alerts',         emoji: '💬', ack: 91, color: '#A78BFA' },
    { label: 'In-app Banners',     emoji: '🔔', ack: 83, color: '#F59E0B' },
  ];

  return (
    <div className="card" style={{ padding: 24 }}>
      <div style={{ marginBottom: 20 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Re-engagement Stats</div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 3 }}>Notification acknowledgment rates per channel</div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {[1, 2, 3, 4].map(i => <Shimmer key={i} style={{ height: 80, flex: 1, minWidth: 120 }} />)}
        </div>
      ) : (
        <>
          {/* Overview pills */}
          <div style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
            {[
              { label: 'Total Sent', val: data.total, color: 'var(--text)' },
              { label: 'Acknowledged', val: data.acknowledged, color: '#10B981' },
              { label: 'Snoozed', val: data.snoozed, color: '#F59E0B' },
              { label: 'Ignored', val: data.ignored, color: '#EF4444' },
            ].map(({ label, val, color }) => (
              <div
                key={label}
                style={{
                  flex: 1, minWidth: 90,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid var(--border)',
                  borderRadius: 10, padding: '12px 14px', textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 20, fontWeight: 800, color, fontFamily: 'JetBrains Mono, monospace' }}>{val}</div>
                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
              </div>
            ))}
          </div>

          {/* Channel rows */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {channels.map(c => (
              <div key={c.label} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>{c.emoji}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                    <span style={{ fontSize: 12, color: 'var(--text)', fontWeight: 500 }}>{c.label}</span>
                    <span style={{ fontSize: 12, fontWeight: 700, color: c.color, fontFamily: 'JetBrains Mono, monospace' }}>
                      {c.ack}%
                    </span>
                  </div>
                  <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%', width: `${c.ack}%`, background: c.color,
                        borderRadius: 3, transition: 'width 1s ease',
                        boxShadow: `0 0 6px ${c.color}50`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

/* ─── AI Summary Card ───────────────────────────────────────────────── */
function AISummaryCard({ loading }: { loading: boolean }) {
  const summary = `This week you showed remarkable consistency — completing 23 of 26 tasks (88.5% completion rate), your best performance this month. Your peak productivity window is 9–11 AM on weekdays, where you close 3× more tasks than the daily average.

Procrastination patterns indicate you delay CRITICAL tasks by an average of 47 minutes before starting, but once started, you complete them 94% of the time. This suggests activation energy is your primary friction point.

You missed 3 deadlines, all on Friday afternoons — consider scheduling low-priority tasks on Friday and reserving CRITICAL items for Mon–Thu. Enabling MONK mode on Friday post-lunch could improve your end-of-week numbers by an estimated 20–30%.

Your 14-day streak is impressive. Keep it going — you're in the top 8% of LIFELINE users by completion rate. 🚀`;

  return (
    <div
      className="card"
      style={{
        padding: 0, overflow: 'hidden',
        border: 'none',
        background: 'transparent',
      }}
    >
      <div
        style={{
          background: 'linear-gradient(135deg, rgba(124,58,237,0.2) 0%, rgba(167,139,250,0.08) 100%)',
          border: '1px solid rgba(124,58,237,0.4)',
          borderRadius: 14,
          padding: 24,
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* Glow orb */}
        <div
          style={{
            position: 'absolute', top: -40, right: -40,
            width: 160, height: 160, borderRadius: '50%',
            background: 'rgba(124,58,237,0.15)',
            filter: 'blur(40px)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div
            style={{
              width: 36, height: 36, borderRadius: 10,
              background: 'linear-gradient(135deg, #7C3AED, #A78BFA)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, boxShadow: '0 0 16px rgba(124,58,237,0.5)',
            }}
          >
            🤖
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>Gemini AI Weekly Analysis</div>
            <div style={{ fontSize: 11, color: '#A78BFA', marginTop: 1 }}>
              Generated {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
          </div>
          <div
            style={{
              marginLeft: 'auto',
              padding: '3px 10px',
              background: 'rgba(124,58,237,0.2)',
              border: '1px solid rgba(124,58,237,0.4)',
              borderRadius: 20,
              fontSize: 10,
              color: '#A78BFA',
              fontWeight: 700,
              letterSpacing: '0.5px',
            }}
          >
            GEMINI AI
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[1, 0.85, 0.9, 0.75].map((w, i) => (
              <Shimmer key={i} style={{ height: 14, width: `${w * 100}%` }} />
            ))}
          </div>
        ) : (
          <div
            style={{
              fontSize: 13.5,
              color: 'var(--text)',
              lineHeight: 1.75,
              whiteSpace: 'pre-line',
            }}
          >
            {summary}
          </div>
        )}
      </div>
    </div>
  );
}

/* ─── Main Page ─────────────────────────────────────────────────────── */
const EMPTY_ANALYTICS: Analytics = {
  overview: {
    total: 0, completed: 0, missed: 0, inProgress: 0, pending: 0,
    completionRate: 0, productivityScore: 0, streak: 0, totalPoints: 0, avgProcrastMins: 0,
  },
  heatmap: {},
  dailyTrend: [],
  byPriority: { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0 },
  reminderStats: { total: 0, acknowledged: 0, ignored: 0, snoozed: 0 },
};

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics>(EMPTY_ANALYTICS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    api
      .getAnalytics()
      .then(res => {
        setData(res);
        setLoading(false);
      })
      .catch(e => {
        setError(e.message);
        setLoading(false);
      });
  }, []);

  const { overview, heatmap, dailyTrend, byPriority, reminderStats } = data;

  /* Score color */
  const scoreColor =
    overview.productivityScore >= 80
      ? '#10B981'
      : overview.productivityScore >= 60
      ? '#F59E0B'
      : '#EF4444';

  return (
    <div
      style={{
        padding: '28px 32px',
        maxWidth: 1200,
        margin: '0 auto',
        animation: 'fadeIn 0.3s ease-out',
      }}
    >
      {/* ── Header ── */}
      <div style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h1
              style={{
                fontSize: 26, fontWeight: 800, color: 'var(--text)',
                letterSpacing: -0.5, lineHeight: 1.2,
              }}
            >
              📊 Analytics &amp; Insights
            </h1>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 5 }}>
              30-day behavioral analysis powered by Gemini AI
            </p>
          </div>

          <button
            className="btn btn-ghost"
            onClick={() => {
              setLoading(true);
              api.getAnalytics().then(r => { setData(r); setLoading(false); }).catch(() => setLoading(false));
            }}
            style={{ fontSize: 12 }}
          >
            🔄 Refresh
          </button>
        </div>

        {error && (
          <div
            style={{
              marginTop: 12, padding: '10px 14px',
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)',
              borderRadius: 8, fontSize: 13, color: '#EF4444',
            }}
          >
            ⚠️ {error} — Showing cached / demo data
          </div>
        )}
      </div>

      {/* ── Top Stats ── */}
      <div style={{ display: 'flex', gap: 16, marginBottom: 24, flexWrap: 'wrap' }}>
        <StatCard
          label="Productivity Score"
          value={overview.productivityScore}
          suffix="/100"
          icon="⚡"
          color={scoreColor}
          loading={loading}
          extra={
            <div style={{ height: 4, background: 'var(--border)', borderRadius: 2, overflow: 'hidden', marginTop: 4 }}>
              <div
                style={{
                  height: '100%',
                  width: loading ? '0%' : `${overview.productivityScore}%`,
                  background: scoreColor,
                  borderRadius: 2,
                  transition: 'width 1s ease',
                  boxShadow: `0 0 8px ${scoreColor}60`,
                }}
              />
            </div>
          }
        />
        <StatCard
          label="Completion Rate"
          value={loading ? '—' : `${overview.completionRate.toFixed(1)}`}
          suffix="%"
          icon="✅"
          color="#10B981"
          loading={loading}
        />
        <StatCard
          label="Avg Procrastination"
          value={overview.avgProcrastMins}
          suffix=" min"
          icon="⏳"
          color="#F59E0B"
          loading={loading}
        />
        <StatCard
          label="Daily Streak"
          value={overview.streak}
          icon="🔥"
          color="#F97316"
          loading={loading}
          extra={
            !loading ? (
              <div
                className="animate-streak"
                style={{ fontSize: 11, color: '#F97316', fontWeight: 600, marginTop: 2 }}
              >
                🔥 days on fire
              </div>
            ) : null
          }
        />
        <StatCard
          label="Total Points"
          value={overview.totalPoints.toLocaleString()}
          icon="⭐"
          color="#A78BFA"
          loading={loading}
        />
      </div>

      {/* ── Heatmap (full width) ── */}
      <div style={{ marginBottom: 24 }}>
        <Heatmap data={heatmap} loading={loading} />
      </div>

      {/* ── Trend + Priority ── */}
      <div style={{ display: 'flex', gap: 20, marginBottom: 24, flexWrap: 'wrap' }}>
        <div style={{ flex: '2 1 380px', minWidth: 0 }}>
          <TrendChart data={dailyTrend} loading={loading} />
        </div>
        <div style={{ flex: '1 1 260px', minWidth: 0 }}>
          <PriorityBreakdown data={byPriority} loading={loading} />
        </div>
      </div>

      {/* ── Re-engagement ── */}
      <div style={{ marginBottom: 24 }}>
        <ReEngagementStats data={reminderStats} loading={loading} />
      </div>

      {/* ── AI Summary ── */}
      <AISummaryCard loading={loading} />
    </div>
  );
}
