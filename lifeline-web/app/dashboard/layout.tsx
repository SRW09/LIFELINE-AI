'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { api, User, Mode } from '@/lib/api';

const NAV_ITEMS = [
  { href: '/dashboard', icon: '🎯', label: 'Dashboard' },
  { href: '/dashboard/tasks', icon: '✅', label: 'My Tasks' },
  { href: '/dashboard/analytics', icon: '📊', label: 'Analytics' },
  { href: '/dashboard/modes', icon: '🎮', label: 'Mode System' },
  { href: '/dashboard/focus', icon: '🧘', label: 'Focus Timer' },
  { href: '/dashboard/settings', icon: '⚙️', label: 'Settings' },
];

const MODE_META: Record<Mode, { label: string; color: string; emoji: string }> = {
  MONK:      { label: 'Monk', color: '#A78BFA', emoji: '🧘' },
  CALM:      { label: 'Calm', color: '#38BDF8', emoji: '🌊' },
  HYPER:     { label: 'Hyper', color: '#F59E0B', emoji: '⚡' },
  EMERGENCY: { label: 'Emergency', color: '#EF4444', emoji: '🚨' },
  AUTO:      { label: 'Auto', color: '#10B981', emoji: '🤖' },
};

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [mode, setMode] = useState<Mode>('CALM');
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('lifeline_token');
    if (!token) {
      router.push('/');
      return;
    }
    const stored = localStorage.getItem('lifeline_user');
    if (stored) setUser(JSON.parse(stored));

    api.getMode().then(r => setMode(r.currentMode)).catch(() => {});
  }, [router]);

  const handleModeSwitch = useCallback(async (newMode: Mode) => {
    try {
      await api.setMode(newMode);
      setMode(newMode);
    } catch (e) {
      console.error('Mode switch failed');
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('lifeline_token');
    localStorage.removeItem('lifeline_user');
    router.push('/');
  };

  const modeMeta = MODE_META[mode];

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#0C0C14' }}>
      {/* Sidebar */}
      <aside style={{
        width: collapsed ? 64 : 230,
        flexShrink: 0,
        background: '#0F0F1A',
        borderRight: '1px solid #1E1E30',
        height: '100vh',
        position: 'sticky',
        top: 0,
        display: 'flex',
        flexDirection: 'column',
        transition: 'width 0.25s ease',
        overflow: 'hidden',
        zIndex: 50,
      }}>
        {/* Logo */}
        <div style={{
          padding: collapsed ? '16px 0' : '16px 16px 14px',
          borderBottom: '1px solid #1E1E30',
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'space-between',
          gap: 10,
        }}>
          {!collapsed && (
            <div>
              <div style={{
                fontSize: 16, fontWeight: 900,
                background: 'linear-gradient(135deg, #A78BFA, #7C3AED)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                letterSpacing: -0.5,
              }}>⚡ LIFELINE AI</div>
              <div style={{ fontSize: 9, color: '#4B5563', fontFamily: 'monospace', marginTop: 2 }}>
                Vibe2Ship Hackathon
              </div>
            </div>
          )}
          {collapsed && <span style={{ fontSize: 20 }}>⚡</span>}
          <button
            onClick={() => setCollapsed(!collapsed)}
            style={{
              background: 'transparent', border: 'none', color: '#6B7280',
              cursor: 'pointer', fontSize: 14, padding: 4,
              transition: 'color 0.2s', flexShrink: 0,
            }}
          >{collapsed ? '→' : '←'}</button>
        </div>

        {/* Mode indicator */}
        {!collapsed && (
          <div style={{
            margin: '12px 12px 0',
            background: `${modeMeta.color}15`,
            border: `1px solid ${modeMeta.color}33`,
            borderRadius: 8, padding: '8px 12px',
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: modeMeta.color,
              animation: 'pulse 2s infinite',
              boxShadow: `0 0 6px ${modeMeta.color}`,
            }} />
            <div>
              <div style={{ fontSize: 10, color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Mode</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: modeMeta.color }}>
                {modeMeta.emoji} {modeMeta.label}
              </div>
            </div>
          </div>
        )}

        {/* Nav */}
        <nav style={{ flex: 1, padding: '12px 0', overflowY: 'auto' }}>
          {NAV_ITEMS.map(item => {
            const isActive = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href));
            return (
              <Link key={item.href} href={item.href} style={{ textDecoration: 'none' }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: collapsed ? 0 : 10,
                  justifyContent: collapsed ? 'center' : 'flex-start',
                  padding: collapsed ? '10px 0' : '9px 16px',
                  cursor: 'pointer',
                  color: isActive ? '#C4B5FD' : '#6B7280',
                  background: isActive ? 'rgba(124,58,237,0.1)' : 'transparent',
                  borderLeft: `2px solid ${isActive ? '#7C3AED' : 'transparent'}`,
                  transition: 'all 0.15s',
                  fontSize: 13, fontWeight: isActive ? 600 : 400,
                }}>
                  <span style={{ fontSize: 16, flexShrink: 0 }}>{item.icon}</span>
                  {!collapsed && <span>{item.label}</span>}
                </div>
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        {user && (
          <div style={{
            borderTop: '1px solid #1E1E30',
            padding: collapsed ? '12px 0' : '12px',
          }}>
            {!collapsed && (
              <>
                {/* Streak & Points */}
                <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
                  <div style={{
                    flex: 1, background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)',
                    borderRadius: 8, padding: '6px 8px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 14 }} className="animate-streak">🔥</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#F59E0B' }}>{user.streak}</div>
                    <div style={{ fontSize: 9, color: '#6B7280' }}>streak</div>
                  </div>
                  <div style={{
                    flex: 1, background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)',
                    borderRadius: 8, padding: '6px 8px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 14 }}>⭐</div>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#A78BFA' }}>{user.totalPoints}</div>
                    <div style={{ fontSize: 9, color: '#6B7280' }}>points</div>
                  </div>
                </div>

                {/* User info */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                  <div style={{
                    width: 32, height: 32, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #7C3AED, #A78BFA)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, fontWeight: 700, color: 'white', flexShrink: 0,
                  }}>{user.name[0]?.toUpperCase()}</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#E2E8F0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.name}</div>
                    <div style={{ fontSize: 10, color: '#6B7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user.email}</div>
                  </div>
                </div>

                <button onClick={handleLogout} style={{
                  width: '100%', padding: '6px', background: 'transparent',
                  border: '1px solid #1E1E30', borderRadius: 6, color: '#6B7280',
                  fontSize: 11, cursor: 'pointer', fontFamily: 'inherit',
                  transition: 'all 0.15s',
                }}>Sign Out</button>
              </>
            )}
            {collapsed && (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%',
                  background: 'linear-gradient(135deg, #7C3AED, #A78BFA)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 13, fontWeight: 700, color: 'white',
                }}>{user.name[0]?.toUpperCase()}</div>
              </div>
            )}
          </div>
        )}
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, overflowY: 'auto', minHeight: '100vh' }}>
        {children}
      </main>
    </div>
  );
}
