'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleDemoLogin() {
    setLoading(true);
    setError('');
    try {
      const { token, user } = await api.demoLogin();
      localStorage.setItem('lifeline_token', token);
      localStorage.setItem('lifeline_user', JSON.stringify(user));
      router.push('/dashboard');
    } catch (e: any) {
      setError(e.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setError('');
    try {
      const { token, user } = await api.login(email, name);
      localStorage.setItem('lifeline_token', token);
      localStorage.setItem('lifeline_user', JSON.stringify(user));
      router.push('/dashboard');
    } catch (e: any) {
      setError(e.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#0C0C14',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background gradient orbs */}
      <div style={{
        position: 'absolute', top: '15%', left: '20%',
        width: 400, height: 400,
        background: 'radial-gradient(circle, rgba(124,58,237,0.15) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(40px)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', bottom: '20%', right: '15%',
        width: 300, height: 300,
        background: 'radial-gradient(circle, rgba(16,185,129,0.1) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(40px)',
        pointerEvents: 'none',
      }} />
      <div style={{
        position: 'absolute', top: '60%', left: '60%',
        width: 250, height: 250,
        background: 'radial-gradient(circle, rgba(59,130,246,0.08) 0%, transparent 70%)',
        borderRadius: '50%',
        filter: 'blur(40px)',
        pointerEvents: 'none',
      }} />

      <div style={{
        width: '100%',
        maxWidth: 440,
        padding: '0 20px',
        animation: 'fadeIn 0.5s ease-out',
      }}>
        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{
            width: 64, height: 64,
            background: 'linear-gradient(135deg, #7C3AED, #A78BFA)',
            borderRadius: 16,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 28,
            margin: '0 auto 16px',
            boxShadow: '0 0 30px rgba(124,58,237,0.4)',
          }}>⚡</div>
          <h1 style={{
            fontSize: 32, fontWeight: 900, color: '#fff', marginBottom: 8,
            background: 'linear-gradient(135deg, #A78BFA, #7C3AED)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>LIFELINE AI</h1>
          <p style={{ color: '#6B7280', fontSize: 14 }}>
            Proactive AI that re-engages you before deadlines slip
          </p>
          <div style={{
            marginTop: 8, fontSize: 11, color: '#4B5563',
            fontFamily: 'monospace',
          }}>
            Vibe2Ship Hackathon • Coding Ninjas × Google for Developers
          </div>
        </div>

        {/* Demo CTA */}
        <div style={{
          background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(167,139,250,0.1))',
          border: '1px solid rgba(124,58,237,0.3)',
          borderRadius: 12, padding: 20, marginBottom: 20,
          textAlign: 'center',
        }}>
          <div style={{ fontSize: 13, color: '#A78BFA', fontWeight: 600, marginBottom: 4 }}>
            🎯 Try the live demo
          </div>
          <div style={{ fontSize: 12, color: '#6B7280', marginBottom: 16 }}>
            Pre-loaded with sample tasks, analytics & 7-day streak
          </div>
          <button
            onClick={handleDemoLogin}
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px 24px',
              background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
              color: 'white',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'all 0.2s',
              boxShadow: '0 0 20px rgba(124,58,237,0.3)',
              opacity: loading ? 0.7 : 1,
              fontFamily: 'inherit',
            }}
          >
            {loading ? '⚡ Loading...' : '⚡ Launch Demo Dashboard'}
          </button>
        </div>

        {/* Divider */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20,
        }}>
          <div style={{ flex: 1, height: 1, background: '#1E1E30' }} />
          <span style={{ color: '#374151', fontSize: 12 }}>or sign in with email</span>
          <div style={{ flex: 1, height: 1, background: '#1E1E30' }} />
        </div>

        {/* Email login */}
        <form onSubmit={handleLogin} style={{
          background: '#131320',
          border: '1px solid #1E1E30',
          borderRadius: 12, padding: 24,
        }}>
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, color: '#9CA3AF', marginBottom: 6, fontWeight: 600 }}>
              Your Name
            </label>
            <input
              type="text"
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="e.g. Sohan"
              className="input"
            />
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, color: '#9CA3AF', marginBottom: 6, fontWeight: 600 }}>
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="input"
            />
          </div>

          {error && (
            <div style={{
              background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
              borderRadius: 8, padding: '10px 14px', marginBottom: 16,
              color: '#EF4444', fontSize: 13,
            }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-ghost" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Signing in...' : 'Continue with Email →'}
          </button>
        </form>

        {/* Features pills */}
        <div style={{
          display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center', marginTop: 24,
        }}>
          {['🧠 Behavioral AI', '⚡ Text-to-Task', '🎮 5 Smart Modes', '🔄 Re-engagement Engine'].map(f => (
            <span key={f} style={{
              fontSize: 11, padding: '4px 10px', borderRadius: 20,
              background: 'rgba(30,30,48,0.8)', border: '1px solid #252540',
              color: '#6B7280',
            }}>{f}</span>
          ))}
        </div>
      </div>
    </div>
  );
}
