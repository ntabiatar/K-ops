import { useState, useEffect } from 'react';
import { BookOpen, Plus, Trash2, Save, Image, Tag } from 'lucide-react';
import { db } from '../db/dexie';
import { fmtDate } from '../utils/helpers';

export default function Journal({ trades }) {
  const [entries, setEntries] = useState([]);
  const [newEntry, setNewEntry] = useState('');
  const [selectedTrade, setSelectedTrade] = useState('');
  const [mood, setMood] = useState('neutral');

  useEffect(() => {
    loadEntries();
  }, []);

  const loadEntries = async () => {
    const all = await db.journalEntries.orderBy('timestamp').reverse().toArray();
    setEntries(all);
  };

  const addEntry = async () => {
    if (!newEntry.trim()) return;
    await db.journalEntries.add({
      tradeId: selectedTrade || null,
      content: newEntry,
      mood,
      timestamp: new Date().toISOString(),
    });
    setNewEntry('');
    setSelectedTrade('');
    await loadEntries();
  };

  const deleteEntry = async (id) => {
    await db.journalEntries.delete(id);
    await loadEntries();
  };

  const moodColors = {
    confident: 'text-trade-profit',
    neutral: 'text-khoiban-muted',
    anxious: 'text-yellow-500',
    revenge: 'text-trade-loss',
    fomo: 'text-purple-400',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-khoiban-text">Trading Journal</h2>
      </div>

      <div className="bg-khoiban-surface rounded-2xl border border-khoiban-border p-5 space-y-4">
        <div className="flex gap-3">
          <select
            value={selectedTrade}
            onChange={e => setSelectedTrade(e.target.value)}
            className="bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text focus:outline-none"
          >
            <option value="">Link to trade (optional)</option>
            {trades.map(t => (
              <option key={t.id} value={t.id}>{t.symbol} - {fmtDate(t.closeDate || t.openDate, 'MMM dd')}</option>
            ))}
          </select>
          <select
            value={mood}
            onChange={e => setMood(e.target.value)}
            className="bg-khoiban-bg border border-khoiban-border rounded-lg px-3 py-2.5 text-sm text-khoiban-text"
          >
            <option value="confident">Confident</option>
            <option value="neutral">Neutral</option>
            <option value="anxious">Anxious</option>
            <option value="revenge">Revenge</option>
            <option value="fomo">FOMO</option>
          </select>
        </div>
        <textarea
          value={newEntry}
          onChange={e => setNewEntry(e.target.value)}
          rows={4}
          placeholder="Write your journal entry..."
          className="w-full bg-khoiban-bg border border-khoiban-border rounded-lg px-4 py-3 text-sm text-khoiban-text placeholder-khoiban-muted/50 focus:outline-none focus:ring-2 focus:ring-khoiban-gold/30 resize-none"
        />
        <div className="flex justify-end">
          <button
            onClick={addEntry}
            className="flex items-center gap-2 px-5 py-2.5 bg-khoiban-gold text-khoiban-bg font-semibold text-sm rounded-lg hover:bg-khoiban-gold/90 transition-colors"
          >
            <Save className="w-4 h-4" />
            Save Entry
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {entries.map(entry => (
          <div key={entry.id} className="bg-khoiban-surface rounded-xl border border-khoiban-border p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className={`text-xs font-medium uppercase ${moodColors[entry.mood] || 'text-khoiban-muted'}`}>
                  {entry.mood}
                </span>
                <span className="text-xs text-khoiban-muted">{fmtDate(entry.timestamp, 'MMM dd, yyyy HH:mm')}</span>
              </div>
              <button onClick={() => deleteEntry(entry.id)} className="p-1.5 text-khoiban-muted hover:text-trade-loss transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-khoiban-text whitespace-pre-wrap">{entry.content}</p>
            {entry.tradeId && (
              <div className="mt-2 inline-flex items-center gap-1 text-xs text-khoiban-gold bg-khoiban-gold/10 px-2 py-1 rounded-full">
                <Tag className="w-3 h-3" />
                Linked to trade
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
