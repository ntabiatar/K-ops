import Dexie from 'dexie';

export const db = new Dexie('KhoibanTradeHub');

db.version(1).stores({
  trades: '++id, symbol, direction, status, openDate, closeDate, pnl, setup, mistake, tags',
  tradeLegs: '++id, tradeId, type, price, size, timestamp',
  screenshots: '++id, tradeId, blob, caption, timestamp',
  tags: '++id, name, category, color',
  setups: '++id, name, description, winCount, lossCount',
  mistakes: '++id, name, description, occurrenceCount',
  journalEntries: '++id, tradeId, content, mood, timestamp',
  syncQueue: '++id, table, action, payload, timestamp, synced',
  settings: 'key, value',
  dailyBalances: 'date, balance, equity',
});

// Seed default tags, setups, mistakes
export async function seedDefaults() {
  const count = await db.tags.count();
  if (count > 0) return;

  await db.tags.bulkAdd([
    { name: 'Breakout', category: 'setup', color: '#D4AF37' },
    { name: 'Pullback', category: 'setup', color: '#2563EB' },
    { name: 'Reversal', category: 'setup', color: '#10B981' },
    { name: 'Trend Following', category: 'setup', color: '#8B5CF6' },
    { name: 'FOMO Entry', category: 'mistake', color: '#EF4444' },
    { name: 'No Stop Loss', category: 'mistake', color: '#EF4444' },
    { name: 'Overleveraged', category: 'mistake', color: '#EF4444' },
    { name: 'Revenge Trading', category: 'mistake', color: '#EF4444' },
    { name: 'Early Exit', category: 'mistake', color: '#F59E0B' },
    { name: 'Choppy Market', category: 'condition', color: '#94A3B8' },
    { name: 'High Volatility', category: 'condition', color: '#94A3B8' },
    { name: 'News Event', category: 'condition', color: '#94A3B8' },
  ]);

  await db.setups.bulkAdd([
    { name: 'Support Bounce', description: 'Price bouncing off established support', winCount: 0, lossCount: 0 },
    { name: 'Resistance Break', description: 'Clean break above resistance with volume', winCount: 0, lossCount: 0 },
    { name: 'Moving Average Cross', description: 'Golden/Death cross on key MAs', winCount: 0, lossCount: 0 },
    { name: 'Supply/Demand Zone', description: 'Entry at institutional supply/demand', winCount: 0, lossCount: 0 },
  ]);

  await db.mistakes.bulkAdd([
    { name: 'Chasing Price', description: 'Entering after extended move', occurrenceCount: 0 },
    { name: 'Ignoring Risk Management', description: 'Risking more than planned', occurrenceCount: 0 },
    { name: 'Trading Without Plan', description: 'No predefined entry/exit rules', occurrenceCount: 0 },
    { name: 'Emotional Trading', description: 'Decisions driven by fear/greed', occurrenceCount: 0 },
  ]);
}

export async function addTrade(tradeData) {
  const id = await db.trades.add(tradeData.trade);
  if (tradeData.legs?.length) {
    await db.tradeLegs.bulkAdd(tradeData.legs.map(l => ({ ...l, tradeId: id })));
  }
  if (tradeData.screenshots?.length) {
    await db.screenshots.bulkAdd(tradeData.screenshots.map(s => ({ ...s, tradeId: id })));
  }
  await db.syncQueue.add({ table: 'trades', action: 'create', payload: { ...tradeData.trade, id }, timestamp: Date.now(), synced: 0 });
  return id;
}

export async function updateTrade(id, tradeData) {
  await db.trades.update(id, tradeData.trade);
  if (tradeData.legs?.length) {
    await db.tradeLegs.where('tradeId').equals(id).delete();
    await db.tradeLegs.bulkAdd(tradeData.legs.map(l => ({ ...l, tradeId: id })));
  }
  await db.syncQueue.add({ table: 'trades', action: 'update', payload: { ...tradeData.trade, id }, timestamp: Date.now(), synced: 0 });
}

export async function deleteTrade(id) {
  await db.tradeLegs.where('tradeId').equals(id).delete();
  await db.screenshots.where('tradeId').equals(id).delete();
  await db.journalEntries.where('tradeId').equals(id).delete();
  await db.trades.delete(id);
  await db.syncQueue.add({ table: 'trades', action: 'delete', payload: { id }, timestamp: Date.now(), synced: 0 });
}

export async function getTradeWithDetails(id) {
  const trade = await db.trades.get(id);
  if (!trade) return null;
  const legs = await db.tradeLegs.where('tradeId').equals(id).toArray();
  const screenshots = await db.screenshots.where('tradeId').equals(id).toArray();
  const journal = await db.journalEntries.where('tradeId').equals(id).toArray();
  return { ...trade, legs, screenshots, journal };
}
