import type { ScanRecord, WasteCategoryId } from '../types/waste';

export const MAX_HISTORY_ITEMS = 50;
const STORAGE_KEY = 'tachrac-history-v1';

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function loadHistory(storage?: Storage): ScanRecord[] {
  const store = getStorage(storage);
  if (!store) return [];

  try {
    const raw = store.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ScanRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as ScanRecord).id === 'string' &&
        typeof (item as ScanRecord).className === 'string' &&
        typeof (item as ScanRecord).probability === 'number'
    );
  } catch {
    return [];
  }
}

export function appendHistory(record: ScanRecord, storage?: Storage): ScanRecord[] {
  const current = loadHistory(storage);
  const next = [record, ...current].slice(0, MAX_HISTORY_ITEMS);
  const store = getStorage(storage);
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

export function clearHistory(storage?: Storage): void {
  const store = getStorage(storage);
  if (!store) return;
  try {
    store.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage removal errors
  }
}

export function summarizeByCategory(
  records: ScanRecord[]
): Record<WasteCategoryId, number> {
  const counts: Record<WasteCategoryId, number> = {
    plastic: 0,
    paper: 0,
    glass: 0,
    metal: 0,
    organic: 0,
    hazardous: 0,
    other: 0,
  };

  for (const rec of records) {
    if (rec.categoryId in counts) {
      counts[rec.categoryId] += 1;
    }
  }

  return counts;
}
