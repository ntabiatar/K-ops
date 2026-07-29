import React, { useState, useMemo } from 'react';
import { useDB } from '../context/DBContext';

const theme = {
  bg: '#0a0a0a', bgElevated: '#111111', bgCard: '#141414', border: '#2a2a2a',
  gold: '#d4af37', text: '#e0e0e0', textMuted: '#888888', textSecondary: '#a0a0a0',
  success: '#22c55e', danger: '#ef4444'
};

const CalendarView = () => {
  const { currentAccount, trades } = useDB();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay();

  const dailyData = useMemo(() => {
    const map = new Map();
    if (!currentAccount) return map;
    trades.forEach(trade => {
      const d = new Date(trade.date);
      const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      if (!map.has(key)) map.set(key, { pnl: 0, trades: [] });
      const entry = map.get(key);
      entry.pnl += parseFloat(trade.pnl) || 0;
      entry.trades.push(trade);
    });
    return map;
  }, [trades, currentAccount]);

  const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const dayLabels = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const getDayData = (day) => {
    const key = `${year}-${month}-${day}`;
    return dailyData.get(key) || { pnl: 0, trades: [] };
  };

  if (!currentAccount) {
    return <div style={{ padding: '48px 24px', textAlign: 'center', color: theme.textMuted }}><h2>Select an account</h2></div>;
  }

  return (
    <div style={{ padding: '24px', maxWidth: '1100px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ margin: 0, fontSize: '22px', fontWeight: 600 }}>Trade Calendar</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <button onClick={prevMonth} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, color: theme.text, padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}>← Prev</button>
          <span style={{ fontSize: '16px', fontWeight: 600, minWidth: '140px', textAlign: 'center' }}>{monthNames[month]} {year}</span>
          <button onClick={nextMonth} style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, color: theme.text, padding: '6px 14px', borderRadius: '6px', cursor: 'pointer', fontSize: '14px' }}>Next →</button>
        </div>
      </div>

      <div style={{ background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px', marginBottom: '8px' }}>
          {dayLabels.map(d => <div key={d} style={{ textAlign: 'center', fontSize: '11px', color: theme.textMuted, textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>{d}</div>)}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '8px' }}>
          {Array.from({ length: firstDayOfMonth }).map((_, i) => <div key={`empty-${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1;
            const data = getDayData(day);
            const hasData = data.trades.length > 0;
            return (
              <button key={day} onClick={() => hasData && setSelectedDay(day)}
                style={{
                  aspectRatio: '1.1', borderRadius: '8px', border: `1px solid ${selectedDay === day ? theme.gold + '66' : theme.border}`,
                  background: hasData ? (data.pnl >= 0 ? `rgba(34,197,94,${0.1 + Math.min(Math.abs(data.pnl)/500,0.5)})` : `rgba(239,68,68,${0.1 + Math.min(Math.abs(data.pnl)/500,0.5)})`) : theme.bgElevated,
                  color: hasData ? (data.pnl >= 0 ? theme.success : theme.danger) : theme.textMuted,
                  cursor: hasData ? 'pointer' : 'default', display: 'flex', flexDirection: 'column',
                  alignItems: 'center', justifyContent: 'center', gap: '2px', transition: 'all 0.2s', position: 'relative'
                }}>
                <span style={{ fontSize: '13px', fontWeight: 600 }}>{day}</span>
                {hasData && <span style={{ fontSize: '10px', fontWeight: 700 }}>{data.pnl >= 0 ? '+' : ''}{data.pnl.toFixed(0)}</span>}
                {hasData && <span style={{ position: 'absolute', top: '4px', right: '4px', width: '5px', height: '5px', borderRadius: '50%', background: data.pnl >= 0 ? theme.success : theme.danger }} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Drawer */}
      {selectedDay && (
        <div style={{ marginTop: '20px', background: theme.bgCard, border: `1px solid ${theme.border}`, borderRadius: '12px', padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0, fontSize: '16px', color: theme.gold }}>Trades — {monthNames[month]} {selectedDay}, {year}</h3>
            <button onClick={() => setSelectedDay(null)} style={{ background: 'none', border: 'none', color: theme.textMuted, cursor: 'pointer', fontSize: '18px' }}>✕</button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {getDayData(selectedDay).trades.map(trade => (
              <div key={trade.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: theme.bgElevated, borderRadius: '8px', border: `1px solid ${theme.border}` }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: theme.text }}>{trade.pair || trade.symbol || 'Unknown Pair'}</div>
                  <div style={{ fontSize: '11px', color: theme.textMuted, marginTop: '2px' }}>{trade.setupName || 'No setup tag'}</div>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: (parseFloat(trade.pnl)||0) >= 0 ? theme.success : theme.danger }}>
                  {(parseFloat(trade.pnl)||0) >= 0 ? '+' : ''}${parseFloat(trade.pnl||0).toFixed(2)}
                </div>
              </div>
            ))}
            {getDayData(selectedDay).trades.length === 0 && <div style={{ color: theme.textMuted, fontSize: '13px' }}>No trades for this day.</div>}
          </div>
        </div>
      )}
    </div>
  );
};

export default CalendarView;
