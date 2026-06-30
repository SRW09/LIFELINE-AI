'use client';

import { useState, useEffect, useCallback } from 'react';
import { api, Mode, ModeConfig } from '@/lib/api';

// ─── Types / Meta ────────────────────────────────────────────────────────────

interface ModeDefinition {
  key: Mode;
  emoji: string;
  name: string;
  tagline: string;
  color: string;
  shadowColor: string;
  behaviors: string[];
  description: string;
}

const MODE_DEFS: ModeDefinition[] = [
  {
    key: 'MONK',
    emoji: '🧘',
    name: 'Monk',
    tagline: 'Deep Focus — Total Silence',
    color: '#A78BFA',
    shadowColor: 'rgba(167,139,250,0.3)',
    description: 'Maximum concentration. All distractions eliminated. Reminders are suppressed unless CRITICAL.',
    behaviors: [
      'Notifications suppressed (non-critical)',
      'Site blocking enabled',
      'Long reminder intervals',
      'Escalation disabled',
      'Quiet hours always on',
    ],
  },
  {
    key: 'CALM',
    emoji: '🌊',
    name: 'Calm',
    tagline: 'Balanced — Default Daily Mode',
    color: '#38BDF8',
    shadowColor: 'rgba(56,189,248,0.3)',
    description: 'Your everyday workhorse. Balanced reminders, moderate pacing. Perfect for normal work days.',
    behaviors: [
      'Regular reminder intervals',
      'Gentle escalation',
      'Respects quiet hours',
      'AI adaptive scheduling',
      'Balanced interruptions',
    ],
  },
  {
    key: 'HYPER',
    emoji: '⚡',
    name: 'Hyper',
    tagline: 'Urgent — Deadline Crunch',
    color: '#F59E0B',
    shadowColor: 'rgba(245,158,11,0.3)',
    description: 'High-urgency mode for crunch time. Frequent reminders, aggressive escalation, override quiet hours.',
    behaviors: [
      'Frequent reminder intervals (15m)',
      'Aggressive escalation active',
      'Overrides quiet hours',
      'Call escalation enabled',
      'Priority filtering active',
    ],
  },
  {
    key: 'EMERGENCY',
    emoji: '🚨',
    name: 'Emergency',
    tagline: 'All Hands — Last Resort',
    color: '#EF4444',
    shadowColor: 'rgba(239,68,68,0.4)',
    description: 'Maximum intervention. Phone calls, constant alerts. Only for genuine deadline emergencies.',
    behaviors: [
      'Reminders every 5 minutes',
      'Full escalation enabled',
      'Phone calls authorized',
      'No quiet hours respected',
      'All channels active',
    ],
  },
  {
    key: 'AUTO',
    emoji: '🤖',
    name: 'Auto',
    tagline: 'AI-Determined — Smart Switching',
    color: '#10B981',
    shadowColor: 'rgba(16,185,129,0.3)',
    description: 'Let LIFELINE AI decide the optimal mode based on your tasks, deadlines, and behavior patterns.',
    behaviors: [
      'Re-evaluates every 30 minutes',
      'Deadline-aware switching',
      'Completion rate tracking',
      'Behavior pattern analysis',
      'Dynamic escalation',
    ],
  },
];

const REMINDER_SCHEDULE = [
  { key: 'T-24h',  calm: '✅', hyper: '✅', emergency: '✅', monk: '—' },
  { key: 'T-12h',  calm: '✅', hyper: '✅', emergency: '✅', monk: '—' },
  { key: 'T-6h',   calm: '✅', hyper: '✅', emergency: '✅', monk: 'CRIT' },
  { key: 'T-3h',   calm: '✅', hyper: '✅', emergency: '✅', monk: 'CRIT' },
  { key: 'T-1h',   calm: '✅', hyper: '✅', emergency: '✅', monk: 'CRIT' },
  { key: 'T-30m',  calm: '—',  hyper: '✅', emergency: '✅', monk: 'CRIT' },
  { key: 'T-15m',  calm: '—',  hyper: '✅', emergency: '✅', monk: 'CRIT' },
  { key: 'T-5m',   calm: '—',  hyper: '—',  emergency: '✅', monk: '—' },
  { key: 'Overdue',calm: '✅', hyper: '✅', emergency: '📞', monk: 'CRIT' },
];

// ─── Pulse Ring ───────────────────────────────────────────────────────────────

function PulseRing({ color, size = 120 }: { color: string; size?: number }) {
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      {/* Outer pulse rings */}
      {[1, 2, 3].map(i => (
        <div
          key={i}
          style={{
            position: 'absolute',
            inset: 0,
            borderRadius: '50%',
            border: `2px solid ${color}`,
            opacity: 0,
            animation: `modeRingPulse 2.4s ease-out ${i * 0.6}s infinite`,
          }}
        />
      ))}
      {/* Inner circle */}
      <div style={{
        position: 'absolute',
        inset: size * 0.15,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${color}25, ${color}10)`,
        border: `2px solid ${color}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.28,
        boxShadow: `0 0 ${size * 0.25}px ${color}60`,
      }}>
        ⚡
      </div>
      <style>{`
        @keyframes modeRingPulse {
          0%   { transform: scale(1);   opacity: 0.8; }
          100% { transform: scale(1.8); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

// ─── Mode Card ────────────────────────────────────────────────────────────────

function ModeCard({
  def, isActive, isLoading, onActivate,
}: {
  def: ModeDefinition;
  isActive: boolean;
  isLoading: boolean;
  onActivate: (mode: Mode) => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        background: isActive ? `${def.color}0D` : '#131320',
        border: `1px solid ${isActive ? def.color : hovered ? '#252540' : '#1E1E30'}`,
        borderRadius: 16,
        padding: '22px 20px',
        transition: 'all 0.25s',
        transform: hovered && !isActive ? 'translateY(-2px)' : 'none',
        boxShadow: isActive ? `0 0 30px ${def.shadowColor}` : hovered ? '0 6px 24px rgba(0,0,0,0.25)' : 'none',
        position: 'relative',
        overflow: 'hidden',
        cursor: isActive ? 'default' : 'pointer',
      }}
      onClick={() => !isActive && !isLoading && onActivate(def.key)}
    >
      {isActive && (
        <div style={{
          position: 'absolute', top: 12, right: 12,
          padding: '3px 10px', borderRadius: 20,
          background: `${def.color}20`, border: `1px solid ${def.color}50`,
          color: def.color, fontSize: 10, fontWeight: 800, letterSpacing: '0.5px',
        }}>
          ACTIVE
        </div>
      )}

      {/* Glow blob */}
      {isActive && (
        <div style={{
          position: 'absolute', bottom: -30, right: -30,
          width: 100, height: 100, borderRadius: '50%',
          background: `radial-gradient(circle, ${def.color}25, transparent 70%)`,
          pointerEvents: 'none',
        }} />
      )}

      {/* Emoji */}
      <div style={{
        fontSize: 42, marginBottom: 12,
        display: 'inline-block',
        animation: isActive ? 'streak-fire 1.5s ease-in-out infinite' : 'none',
      }}>
        {def.emoji}
      </div>

      <div style={{ fontSize: 18, fontWeight: 800, color: isActive ? def.color : '#E2E8F0', marginBottom: 4 }}>
        {def.name}
      </div>
      <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 14, fontStyle: 'italic' }}>{def.tagline}</div>

      {/* Behaviors */}
      <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 18px', display: 'flex', flexDirection: 'column', gap: 5 }}>
        {def.behaviors.map((b, i) => (
          <li key={i} style={{ fontSize: 12, color: '#9CA3AF', display: 'flex', alignItems: 'flex-start', gap: 6 }}>
            <span style={{ color: def.color, flexShrink: 0, marginTop: 1 }}>•</span>
            {b}
          </li>
        ))}
      </ul>

      <button
        disabled={isActive || isLoading}
        onClick={e => { e.stopPropagation(); onActivate(def.key); }}
        style={{
          width: '100%', padding: '9px 0',
          background: isActive ? `${def.color}25` : 'rgba(255,255,255,0.04)',
          border: `1px solid ${isActive ? def.color + '60' : '#1E1E30'}`,
          borderRadius: 8,
          color: isActive ? def.color : '#6B7280',
          fontSize: 13, fontWeight: 700, cursor: isActive ? 'not-allowed' : 'pointer',
          fontFamily: 'inherit', transition: 'all 0.15s',
        }}
      >
        {isLoading ? '⏳ Activating...' : isActive ? `✓ ${def.name} Active` : `Activate ${def.name}`}
      </button>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function ModesPage() {
  const [currentMode, setCurrentMode] = useState<Mode>('CALM');
  const [modeConfig, setModeConfig] = useState<ModeConfig | null>(null);
  const [allModes, setAllModes] = useState<Record<Mode, ModeConfig> | null>(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState<Mode | null>(null);
  const [error, setError] = useState('');
  const [autoRec, setAutoRec] = useState<{ recommended: Mode; reason: string; willSwitch: boolean } | null>(null);
  const [autoLoading, setAutoLoading] = useState(false);

  const fetchMode = useCallback(async () => {
    try {
      const res = await api.getMode();
      setCurrentMode(res.currentMode);
      setModeConfig(res.config);
      setAllModes(res.allModes);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load mode data');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAutoRec = useCallback(async () => {
    setAutoLoading(true);
    try {
      const res = await api.getAutoMode();
      setAutoRec({ recommended: res.recommended, reason: res.reason, willSwitch: res.willSwitch });
    } catch {
      setAutoRec(null);
    } finally {
      setAutoLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMode();
    fetchAutoRec();
  }, [fetchMode, fetchAutoRec]);

  const handleActivate = async (mode: Mode) => {
    if (mode === currentMode) return;
    setActivating(mode);
    setError('');
    try {
      await api.setMode(mode);
      setCurrentMode(mode);
      await fetchMode();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to switch mode');
    } finally {
      setActivating(null);
    }
  };

  const currentDef = MODE_DEFS.find(d => d.key === currentMode)!;

  return (
    <div style={{ padding: '28px 32px', maxWidth: 1100, margin: '0 auto', animation: 'fadeIn 0.4s ease-out' }}>
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: '#E2E8F0', marginBottom: 6 }}>🎮 Mode System</h1>
        <p style={{ fontSize: 14, color: '#6B7280' }}>AI-calibrated intervention intensity · Switch modes to control how LIFELINE manages your focus</p>
      </div>

      {error && (
        <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 10, padding: '12px 16px', color: '#EF4444', fontSize: 14, marginBottom: 20 }}>
          ⚠️ {error}
        </div>
      )}

      {/* ── Current Mode Hero ───────────────────────────────────────── */}
      <div style={{
        background: `linear-gradient(135deg, ${currentDef.color}0A, ${currentDef.color}18)`,
        border: `1px solid ${currentDef.color}40`,
        borderRadius: 20,
        padding: '28px 32px',
        marginBottom: 32,
        display: 'flex',
        alignItems: 'center',
        gap: 28,
        flexWrap: 'wrap',
        boxShadow: `0 0 50px ${currentDef.shadowColor}`,
        position: 'relative',
        overflow: 'hidden',
      }}>
        {/* Bg glow */}
        <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: `radial-gradient(circle, ${currentDef.color}15, transparent 70%)`, pointerEvents: 'none' }} />

        <PulseRing color={currentDef.color} size={110} />

        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', marginBottom: 6 }}>
            Currently Active
          </div>
          <div style={{ fontSize: 36, fontWeight: 900, color: currentDef.color, marginBottom: 6 }}>
            {currentDef.emoji} {currentDef.name} Mode
          </div>
          <div style={{ fontSize: 14, color: '#9CA3AF', marginBottom: 16, lineHeight: 1.6 }}>
            {currentDef.description}
          </div>

          {/* Active settings */}
          {modeConfig && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {modeConfig.notifIntervalMins && (
                <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: `${currentDef.color}15`, color: currentDef.color, border: `1px solid ${currentDef.color}30` }}>
                  ⏱ {modeConfig.notifIntervalMins}m intervals
                </span>
              )}
              {modeConfig.escalation && (
                <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: 'rgba(239,68,68,0.1)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.25)' }}>
                  🔺 Escalation On
                </span>
              )}
              {modeConfig.callEnabled && (
                <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: 'rgba(249,115,22,0.1)', color: '#F97316', border: '1px solid rgba(249,115,22,0.25)' }}>
                  📞 Calls Enabled
                </span>
              )}
              {modeConfig.siteBlocking && (
                <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: 'rgba(59,130,246,0.1)', color: '#3B82F6', border: '1px solid rgba(59,130,246,0.25)' }}>
                  🚫 {modeConfig.siteBlocking}
                </span>
              )}
              {modeConfig.overrideQuiet && (
                <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: 'rgba(245,158,11,0.1)', color: '#F59E0B', border: '1px solid rgba(245,158,11,0.25)' }}>
                  🔕 Overrides Quiet Hours
                </span>
              )}
              {modeConfig.dynamic && (
                <span style={{ fontSize: 12, padding: '4px 10px', borderRadius: 20, background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)' }}>
                  🤖 Dynamic Switching
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ── Mode Grid ───────────────────────────────────────────────── */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>
          Select Mode
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
          {loading ? (
            [0,1,2,3,4].map(i => (
              <div key={i} className="shimmer" style={{ borderRadius: 16, height: 280 }} />
            ))
          ) : (
            MODE_DEFS.map(def => (
              <ModeCard
                key={def.key}
                def={def}
                isActive={currentMode === def.key}
                isLoading={activating === def.key}
                onActivate={handleActivate}
              />
            ))
          )}
        </div>
      </div>

      {/* ── Auto Mode Recommendation ────────────────────────────────── */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>
          🤖 What Auto Mode Would Choose Now
        </div>
        <div style={{ background: '#131320', border: '1px solid #252540', borderRadius: 16, padding: 22 }}>
          {autoLoading ? (
            <div className="shimmer" style={{ borderRadius: 8, height: 80 }} />
          ) : autoRec ? (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                  <div style={{ fontSize: 11, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase' }}>AI Recommendation</div>
                  {autoRec.willSwitch && (
                    <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 20, background: 'rgba(16,185,129,0.1)', color: '#10B981', border: '1px solid rgba(16,185,129,0.25)' }}>
                      AUTO WILL SWITCH
                    </span>
                  )}
                </div>
                {(() => {
                  const recDef = MODE_DEFS.find(d => d.key === autoRec.recommended)!;
                  return (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <span style={{ fontSize: 28 }}>{recDef.emoji}</span>
                      <div>
                        <div style={{ fontSize: 18, fontWeight: 800, color: recDef.color }}>{recDef.name} Mode</div>
                        <div style={{ fontSize: 12, color: '#6B7280' }}>{recDef.tagline}</div>
                      </div>
                    </div>
                  );
                })()}
                <p style={{ fontSize: 13, color: '#9CA3AF', lineHeight: 1.6 }}>{autoRec.reason}</p>
              </div>
              <button
                onClick={() => handleActivate(autoRec.recommended)}
                disabled={currentMode === autoRec.recommended}
                style={{
                  padding: '10px 20px', background: currentMode === autoRec.recommended ? 'rgba(16,185,129,0.1)' : '#10B981',
                  border: '1px solid rgba(16,185,129,0.3)', borderRadius: 10,
                  color: currentMode === autoRec.recommended ? '#10B981' : 'white',
                  fontSize: 13, fontWeight: 700, cursor: currentMode === autoRec.recommended ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit', whiteSpace: 'nowrap', alignSelf: 'flex-start',
                }}
              >
                {currentMode === autoRec.recommended ? '✓ Already Active' : `→ Switch to ${MODE_DEFS.find(d => d.key === autoRec.recommended)?.name}`}
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
              <span style={{ fontSize: 28 }}>🤖</span>
              <div>
                <div style={{ fontSize: 14, color: '#E2E8F0', fontWeight: 600, marginBottom: 4 }}>Auto Analysis Unavailable</div>
                <div style={{ fontSize: 13, color: '#6B7280' }}>Unable to fetch AI recommendation. Make sure you have tasks loaded.</div>
              </div>
              <button onClick={fetchAutoRec} style={{ marginLeft: 'auto', padding: '8px 16px', background: 'transparent', border: '1px solid #252540', borderRadius: 8, color: '#6B7280', fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}>
                Retry
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Notification Schedule Table ──────────────────────────────── */}
      <div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.8px', marginBottom: 16 }}>
          📅 Notification Schedule
        </div>
        <div style={{ background: '#131320', border: '1px solid #1E1E30', borderRadius: 16, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1E1E30' }}>
                <th style={{ padding: '12px 20px', textAlign: 'left', fontSize: 12, color: '#6B7280', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Time Before Deadline
                </th>
                {[
                  { label: '🧘 Monk', color: '#A78BFA' },
                  { label: '🌊 Calm', color: '#38BDF8' },
                  { label: '⚡ Hyper', color: '#F59E0B' },
                  { label: '🚨 Emergency', color: '#EF4444' },
                ].map(col => (
                  <th key={col.label} style={{ padding: '12px 16px', textAlign: 'center', fontSize: 12, color: col.color, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    {col.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {REMINDER_SCHEDULE.map((row, i) => (
                <tr key={row.key} style={{ borderBottom: i < REMINDER_SCHEDULE.length - 1 ? '1px solid #1E1E30' : 'none', transition: 'background 0.15s' }}
                  onMouseEnter={e => (e.currentTarget as HTMLTableRowElement).style.background = 'rgba(255,255,255,0.02)'}
                  onMouseLeave={e => (e.currentTarget as HTMLTableRowElement).style.background = 'transparent'}
                >
                  <td style={{ padding: '11px 20px', fontSize: 14, fontFamily: 'monospace', color: '#E2E8F0', fontWeight: 600 }}>
                    {row.key}
                  </td>
                  {[row.monk, row.calm, row.hyper, row.emergency].map((val, ci) => {
                    const colors = ['#A78BFA', '#38BDF8', '#F59E0B', '#EF4444'];
                    return (
                      <td key={ci} style={{ padding: '11px 16px', textAlign: 'center', fontSize: 14 }}>
                        {val === '✅' ? (
                          <span style={{ color: colors[ci] }}>✅</span>
                        ) : val === '—' ? (
                          <span style={{ color: '#374151' }}>—</span>
                        ) : val === '📞' ? (
                          <span title="Phone call">📞</span>
                        ) : (
                          <span style={{ fontSize: 11, padding: '2px 7px', borderRadius: 4, background: 'rgba(167,139,250,0.15)', color: '#A78BFA', fontWeight: 700 }}>{val}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', gap: 16, marginTop: 12, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#6B7280' }}>✅ = Notification sent</span>
          <span style={{ fontSize: 12, color: '#6B7280' }}>— = Suppressed</span>
          <span style={{ fontSize: 12, color: '#A78BFA' }}>CRIT = Critical tasks only</span>
          <span style={{ fontSize: 12, color: '#6B7280' }}>📞 = Phone call escalation</span>
        </div>
      </div>
    </div>
  );
}
