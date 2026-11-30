import { describe, it, expect } from 'vitest';
import {
  HISTORY_COOKIE_NAME,
  LAST_RESULT_COOKIE_NAME,
  MAX_COOKIE_BYTES,
  MAX_HISTORY_ITEMS,
  appendHistory,
  clearHistory,
  clearLastResult,
  loadHistory,
  loadLastResult,
  readCookieValue,
  saveLastResult,
  summarizeByCategory,
  type CookieJar,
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

function createMemoryCookieJar(): CookieJar & { rawValues: Map<string, string> } {
  const rawValues = new Map<string, string>();
  return {
    rawValues,
    get() {
      return Array.from(rawValues.entries())
        .map(([k, v]) => `${k}=${v}`)
        .join('; ');
    },
    set(cookieString: string) {
      const [kv, ...attrs] = cookieString.split(';');
      const eqIdx = kv.indexOf('=');
      if (eqIdx <= 0) return;
      const name = kv.slice(0, eqIdx).trim();
      const val = kv.slice(eqIdx + 1).trim();
      const isExpired = attrs.some((attr) => attr.trim().toLowerCase() === 'max-age=0');
      if (isExpired) {
        rawValues.delete(name);
      } else {
        rawValues.set(name, val);
      }
    },
  };
}

function makeRecord(
  id: number,
  categoryId: ScanRecord['categoryId'] = 'plastic',
  className = `Label ${id}`
): ScanRecord {
  return {
    id: `rec-${id}`,
    timestamp: 1_700_000_000_000 + id * 1000,
    className,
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

  it('persists Vietnamese scan history in CookieJar even when localStorage is cleared', () => {
    const storage = createMemoryStorage();
    const jar = createMemoryCookieJar();

    appendHistory(makeRecord(1, 'plastic', 'Nhựa tái chế'), storage, jar);
    appendHistory(makeRecord(2, 'organic', 'Rác hữu cơ'), storage, jar);

    expect(readCookieValue(HISTORY_COOKIE_NAME, jar)).not.toBeNull();
    // Simulate reading from cookie alone on fresh storage
    const restored = loadHistory(createMemoryStorage(), jar);
    expect(restored.length).toBe(2);
    expect(restored[0].className).toBe('Rác hữu cơ');
    expect(restored[0].categoryId).toBe('organic');
    expect(restored[1].className).toBe('Nhựa tái chế');
    expect(restored[1].categoryId).toBe('plastic');
  });

  it('enforces browser <= MAX_COOKIE_BYTES limit even when appending 50 long Vietnamese records', () => {
    const storage = createMemoryStorage();
    const jar = createMemoryCookieJar();

    for (let i = 1; i <= MAX_HISTORY_ITEMS; i += 1) {
      appendHistory(
        makeRecord(i, 'paper', `Giấy & Bìa carton sạch loại đặc biệt số ${i}`),
        storage,
        jar
      );
    }

    const encodedCookieVal = jar.rawValues.get(HISTORY_COOKIE_NAME) ?? '';
    expect(encodedCookieVal.length).toBeGreaterThan(0);
    expect(encodedCookieVal.length).toBeLessThanOrEqual(MAX_COOKIE_BYTES);

    const cookieRecords = loadHistory(createMemoryStorage(), jar);
    expect(cookieRecords.length).toBeGreaterThan(10);
    expect(cookieRecords[0].id).toBe(`rec-${MAX_HISTORY_ITEMS}`);
  });

  it('saves, restores, and clears latest prediction result via cookie', () => {
    const jar = createMemoryCookieJar();
    expect(loadLastResult(jar)).toBeNull();

    saveLastResult(
      {
        source: 'camera',
        timestamp: 1_700_000_005_000,
        predictions: [
          { className: 'Thủy tinh', probability: 0.9234 },
          { className: 'Nhựa tái chế', probability: 0.0512 },
        ],
      },
      jar
    );

    expect(jar.rawValues.has(LAST_RESULT_COOKIE_NAME)).toBe(true);
    const restored = loadLastResult(jar);
    expect(restored).not.toBeNull();
    expect(restored?.source).toBe('camera');
    expect(restored?.timestamp).toBe(1_700_000_005_000);
    expect(restored?.predictions[0]).toEqual({ className: 'Thủy tinh', probability: 0.9234 });

    clearLastResult(jar);
    expect(loadLastResult(jar)).toBeNull();
  });

  it('clearHistory removes entries from both Storage and CookieJar (including last result cookie)', () => {
    const storage = createMemoryStorage();
    const jar = createMemoryCookieJar();

    appendHistory(makeRecord(1, 'metal', 'Kim loại / Vỏ lon'), storage, jar);
    saveLastResult(
      {
        source: 'image',
        timestamp: 1_700_000_010_000,
        predictions: [{ className: 'Kim loại / Vỏ lon', probability: 0.89 }],
      },
      jar
    );

    clearHistory(storage, jar);
    expect(loadHistory(storage, jar)).toEqual([]);
    expect(loadLastResult(jar)).toBeNull();
    expect(jar.rawValues.size).toBe(0);
  });
});
