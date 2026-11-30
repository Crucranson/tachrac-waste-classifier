import { describe, it, expect } from 'vitest';
import {
  MAX_HISTORY_ITEMS,
  loadHistory,
  appendHistory,
  clearHistory,
  summarizeByCategory,
} from './historyStorage';
import type { ScanRecord } from '../types/waste';

function createMemoryStorage(initial?: Record<string, string>): Storage {
  const map = new Map<string, string>(Object.entries(initial ?? {}));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

function makeRecord(id: number, categoryId: ScanRecord['categoryId'] = 'plastic'): ScanRecord {
  return {
    id: `rec-${id}`,
    timestamp: 1_700_000_000_000 + id,
    className: `Label ${id}`,
    categoryId,
    probability: 0.91,
    source: 'image',
  };
}

describe('historyStorage', () => {
  it('returns empty array on empty or corrupt JSON storage', () => {
    expect(loadHistory(createMemoryStorage())).toEqual([]);
    expect(loadHistory(createMemoryStorage({ 'tachrac-history-v1': '{bad json' }))).toEqual([]);
    expect(loadHistory(createMemoryStorage({ 'tachrac-history-v1': '{"not":"array"}' }))).toEqual([]);
  });

  it('prepends newest record and caps total records at MAX_HISTORY_ITEMS', () => {
    const storage = createMemoryStorage();
    let list: ScanRecord[] = [];
    for (let i = 1; i <= MAX_HISTORY_ITEMS + 5; i += 1) {
      list = appendHistory(makeRecord(i), storage);
    }
    expect(list.length).toBe(MAX_HISTORY_ITEMS);
    expect(list[0].id).toBe(`rec-${MAX_HISTORY_ITEMS + 5}`);
    expect(loadHistory(storage).length).toBe(MAX_HISTORY_ITEMS);
  });

  it('clears stored history cleanly', () => {
    const storage = createMemoryStorage();
    appendHistory(makeRecord(1), storage);
    expect(loadHistory(storage).length).toBe(1);
    clearHistory(storage);
    expect(loadHistory(storage)).toEqual([]);
  });

  it('summarizes counts per waste category', () => {
    const summary = summarizeByCategory([
      makeRecord(1, 'plastic'),
      makeRecord(2, 'plastic'),
      makeRecord(3, 'organic'),
      makeRecord(4, 'hazardous'),
    ]);
    expect(summary.plastic).toBe(2);
    expect(summary.organic).toBe(1);
    expect(summary.hazardous).toBe(1);
    expect(summary.paper).toBe(0);
    expect(summary.glass).toBe(0);
    expect(summary.metal).toBe(0);
    expect(summary.other).toBe(0);
  });
});
