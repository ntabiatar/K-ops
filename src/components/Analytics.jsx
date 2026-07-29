import React, { useState, useMemo } from 'react';
import { useDB } from '../context/DBContext';
import { Link } from 'react-router-dom';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', goldLight: '#f0d878', text: '#e0e0e0', textMuted: '#888888',
  textSecondary: '#a0a0a0', success: '#22c55e', danger: '#ef4444', warning: '#f59e0b'
};

const SESSIONS = [
  { id: 'asia', label: 'Asia', hours: '20:00-00:00 EST' },
  { id: 'london', label: 'London', hours: '03:00-08:00 EST' },
  { id: 'ny-am', label: 'NY AM', hours: '09:30-12:00 EST' },
  { id: 'ny-pm', label: 'NY PM', hours: '13:00-16:00 EST' },
  { id: 'overnight', label: 'Overnight', hours: '00:00-03:00 EST' }
];

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const Analytics = () => {
  const { currentAccount, trades, setups, rules } = useDB();
  const [activeTab, setActiveTab] = useState('setups');

  // Setup Performance
  const setupStats = useMemo(() => {
    const map = new Map();
    setups.forEach(s => map.set(s.id, { ...s, count: 0, wins: 0, pnl: 0, avgR: 0, totalR: 0 }));
    trades.forEach(t => {
      if (!t.setupTag) return;
      const s = map.get(t.setupTag);
      if (!s) return;
      s.count += 1;
      const pnl = parseFloat(t.pnl) || 0;
      const r = parseFloat(t.rMultiple) || 0;
      s.pnl += pnl;
      s.totalR += r;
      if (pnl > 0) s.wins += 1;
    });
    map.forEach(s => { if (s.count) s.avgR = s.totalR / s.count; });
    return Array.from(map.values()).filter(s => s.count > 0).sort((a, b) => b.pnl - a.pnl);
  }, [trades, setups]);

  // Session Heatmap
  const sessionMatrix = useMemo(() => {
    const matrix = {};
    SESSIONS.forEach(s => { matrix[s.id] = {}; DAYS.forEach(d => matrix[s.id][d] = { pnl: 0, count: 0, wins: 0 }); });
    trades.forEach(t => {
      const d = new Date(t.date);
      const day = DAYS[d.getDay() === 0 ? 6 : d.getDay() - 1];
      const h = d.getHours();
      const sess = SESSIONS.find(s => {
        if (s.startHour < s.endHour) return h >= s.startHour && h < s.endHour;
        return h >= s.startHour || h < s.endHour;
      });
      if (!sess) return;
      const pnl = parseFloat(t.pnl) || 0;
      matrix[sess.id][day].pnl += pnl;
      matrix[sess.id][day].count += 1;
      if (pnl > 0) matrix[sess.id][day].wins += 1;
    });
    return matrix;
  }, [trades]);

  const allPnls = [];
  SESSIONS.forEach(s => DAYS.forEach(d => { if (sessionMatrix[s.id][d].count) allPnls.push(Math.abs(sessionMatrix[s.id][d].pnl)); }));
  const maxSessPnL = Math.max(...allPnls, 1);

  // Win streaks
  const streaks = useMemo(() => {
    const sorted = [...trades].sort((a, b) => new Date(a.date) - new Date(b.date));
    let currentWin = 0, maxWin = 0, currentLoss = 0, maxLoss = 0;
    sorted.forEach(t => {
      const pnl = parseFloat(t.pnl) || 0;
      if (pnl > 0) { currentWin++; currentLoss = 0; maxWin = Math.max(maxWin, currentWin); }
      else if (pnl < 0) { currentLoss++; currentWin = 0; maxLoss = Math.max(maxLoss, currentLoss); }
    });
    return { maxWin, maxLoss };
  }, [trades]);

  if (!currentAccount) {
    return <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}><h2>Select an account to view analytics</h2></div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ margin: '0 0 24px', fontSize: '22px', fontWeight: 600 }}>Analytics Center</h1>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '6px', marginBottom: '24px', borderBottom: `1px solid ${theme.border}`, paddingBottom: '12px' }}>
        {[
          { key: 'setups', label: 'Setup Performance' },
          { key: 'sessions', label: 'Session Heatmap' },
          { key: 'behavior', label: 'Trading Behavior' }
        ].map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)} style={{
            padding: '8px 16px', borderRadius: '6px', border: 'none', background: activeTab === tab.key ? theme.gold : 'transparent',
            color: activeTab === tab.key ? '#0a0a0a' : theme.textSecondary, fontSize: '13px', fontWeight: 600, cursor: 'pointer'
          }}>{tab.label}</button>
        ))}
      </div>

      {/* Setup Performance Tab */}
      {activeTab === 'setups' && (
        <div>
          {setupStats.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 0', color: theme.textMuted }}>
              <div style={{ fontSize: '32px', marginBottom: '12px' }}>◉</div>
              <h3 style={{ color: theme.text }}>No Setup Data</h3>
              <p style={{ fontSize: '14px' }}>Tag your trades with setups to see performance analytics.</p>
              <Link to="/setups" style={{ color: theme.gold, fontSize: '14px', textDecoration: 'none' }}>Manage Setups →</Link>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
              {setupStats.map(s => {
                const wr = s.count ? (s.wins / s.count) * 100 : 0;
                return (
                  <div key={s.id} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px', transition: 'border-color 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.borderColor = theme.gold + '33'} onMouseLeave={e => e.currentTarget.style.borderColor = theme.border}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: s.color || theme.gold }} />
                      <h3 style={{ margin: 0, fontSize: '15px', fontWeight: 600, color: theme.text }}>{s.name}</h3>
                      <span style={{ marginLeft: 'auto', fontSize: '11px', padding: '2px 8px', borderRadius: '4px', background: theme.bgElevated, color: theme.textMuted }}>{s.count} trades</span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                      <div>
                        <div style={{ fontSize: '11px', color: theme.textMuted }}>Win Rate</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: wr >= 50 ? theme.success : theme.danger }}>{wr.toFixed(0)}%</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: theme.textMuted }}>Net P&L</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: s.pnl >= 0 ? theme.success : theme.danger }}>{s.pnl >= 0 ? '+' : ''}${s.pnl.toFixed(0)}</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: theme.textMuted }}>Avg R</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: theme.text }}>{s.avgR.toFixed(2)}R</div>
                      </div>
                      <div>
                        <div style={{ fontSize: '11px', color: theme.textMuted }}>Expectancy</div>
                        <div style={{ fontSize: '18px', fontWeight: 700, color: s.pnl / s.count >= 0 ? theme.success : theme.danger }}>${(s.pnl / s.count).toFixed(2)}</div>
                      </div>
                    </div>
                    <div style={{ height: '4px', background: theme.bgElevated, borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ width: `${wr}%`, height: '100%', background: wr >= 50 ? theme.success : theme.danger, borderRadius: '2px' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Session Heatmap Tab */}
      {activeTab === 'sessions' && (
        <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '24px', overflowX: 'auto' }}>
          <div style={{ minWidth: '700px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '120px repeat(7, 1fr)', gap: '6px', marginBottom: '6px' }}>
              <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', fontWeight: 600 }}>Session</div>
              {DAYS.map(d => <div key={d} style={{ textAlign: 'center', fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', fontWeight: 600 }}>{d}</div>)}
            </div>
            {SESSIONS.map(sess => (
              <div key={sess.id} style={{ display: 'grid', gridTemplateColumns: '120px repeat(7, 1fr)', gap: '6px', marginBottom: '6px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: theme.text }}>{sess.label}</span>
                  <span style={{ fontSize: '10px', color: theme.textMuted }}>{sess.hours}</span>
                </div>
                {DAYS.map(day => {
                  const cell = sessionMatrix[sess.id][day];
                  const has = cell.count > 0;
                  const intensity = has ? Math.abs(cell.pnl) / maxSessPnL : 0;
                  return (
                    <div key={day} style={{
                      aspectRatio: '1.1', borderRadius: '6px', border: `1px solid ${has ? (cell.pnl >= 0 ? theme.success + '44' : theme.danger + '44') : theme.border}`,
                      background: has ? (cell.pnl >= 0 ? `rgba(34,197,94,${0.1 + intensity * 0.5})` : `rgba(239,68,68,${0.1 + intensity * 0.5})`) : theme.bgElevated,
                      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '1px'
                    }}>
                      {has && (
                        <>
                          <span style={{ fontSize: '12px', fontWeight: 700, color: cell.pnl >= 0 ? theme.success : theme.danger }}>{cell.pnl >= 0 ? '+' : ''}{cell.pnl.toFixed(0)}</span>
                          <span style={{ fontSize: '9px', color: theme.textMuted }}>{cell.count}tx</span>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Trading Behavior Tab */}
      {activeTab === 'behavior' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px' }}>
            <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', marginBottom: '8px' }}>Longest Win Streak</div>
            <div style={{ fontSize: '32px', fontWeight: 700, color: theme.success }}>{streaks.maxWin}</div>
            <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '4px' }}>Consecutive winning trades</div>
          </div>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px' }}>
            <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', marginBottom: '8px' }}>Longest Loss Streak</div>
            <div style={{ fontSize: '32px', fontWeight: 700, color: theme.danger }}>{streaks.maxLoss}</div>
            <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '4px' }}>Consecutive losing trades</div>
          </div>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px' }}>
            <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', marginBottom: '8px' }}>Active Rules</div>
            <div style={{ fontSize: '32px', fontWeight: 700, color: theme.gold }}>{rules.length}</div>
            <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '4px' }}>Defined trading rules</div>
          </div>
          <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px' }}>
            <div style={{ fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', marginBottom: '8px' }}>Setup Tags</div>
            <div style={{ fontSize: '32px', fontWeight: 700, color: theme.gold }}>{setups.length}</div>
            <div style={{ fontSize: '12px', color: theme.textSecondary, marginTop: '4px' }}>Configured strategies</div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Analytics;
