import type { PredictionItem, ScanRecord, WasteCategoryId } from '../types/waste';

export const MAX_HISTORY_ITEMS = 50;
export const HISTORY_COOKIE_NAME = 'tachrac_history';
export const LAST_RESULT_COOKIE_NAME = 'tachrac_last_result';
export const DEMO_HISTORY_COOKIE_NAME = 'tachrac_demo_history';
export const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
export const MAX_COOKIE_BYTES = 3600;

const STORAGE_KEY = 'tachrac-history-v1';

export interface CookieJar {
  get(): string;
  set(cookieString: string): void;
}

export interface SavedScanResult {
  predictions: PredictionItem[];
  source: 'camera' | 'image';
  timestamp: number;
}

type CategoryCode = 'p' | 'pa' | 'g' | 'm' | 'o' | 'h' | 'x';
type CompactHistoryTuple = [string, number, string, CategoryCode, number, 'c' | 'i'];

interface CompactSavedResult {
  s: 'c' | 'i';
  t: number;
  p: Array<[string, number]>;
}

const CATEGORY_TO_CODE: Record<WasteCategoryId, CategoryCode> = {
  plastic: 'p',
  paper: 'pa',
  glass: 'g',
  metal: 'm',
  organic: 'o',
  hazardous: 'h',
  other: 'x',
};

const CODE_TO_CATEGORY: Record<CategoryCode, WasteCategoryId> = {
  p: 'plastic',
  pa: 'paper',
  g: 'glass',
  m: 'metal',
  o: 'organic',
  h: 'hazardous',
  x: 'other',
};

const browserCookieJar: CookieJar = {
  get() {
    if (typeof document === 'undefined') return '';
    return document.cookie ?? '';
  },
  set(cookieString: string) {
    if (typeof document === 'undefined') return;
    document.cookie = cookieString;
  },
};

function getStorage(storage?: Storage): Storage | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

function getCookieJar(cookieJar?: CookieJar, isolatedStorage?: Storage): CookieJar | null {
  if (cookieJar) return cookieJar;
  // Keep unit tests that inject a custom in-memory Storage isolated from shared document cookies
  if (isolatedStorage) return null;
  if (typeof document !== 'undefined') {
    return browserCookieJar;
  }
  return null;
}

function secureSuffix(): string {
  if (typeof location !== 'undefined' && location.protocol === 'https:') {
    return '; Secure';
  }
  return '';
}

export function readCookieValue(name: string, jar?: CookieJar): string | null {
  const activeJar = jar ?? (typeof document !== 'undefined' ? browserCookieJar : null);
  if (!activeJar) return null;

  try {
    const rawCookie = activeJar.get();
    if (!rawCookie) return null;
    const prefix = `${name}=`;
    const parts = rawCookie.split(';');
    for (const part of parts) {
      const trimmed = part.trim();
      if (trimmed.startsWith(prefix)) {
        return decodeURIComponent(trimmed.slice(prefix.length));
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function writeCookieValue(
  name: string,
  rawValue: string,
  jar?: CookieJar,
  maxAgeSec = COOKIE_MAX_AGE_SECONDS
): boolean {
  const activeJar = jar ?? (typeof document !== 'undefined' ? browserCookieJar : null);
  if (!activeJar) return false;

  try {
    const encoded = encodeURIComponent(rawValue);
    if (encoded.length > MAX_COOKIE_BYTES) {
      return false;
    }
    activeJar.set(
      `${name}=${encoded}; path=/; max-age=${maxAgeSec}; SameSite=Lax${secureSuffix()}`
    );
    return true;
  } catch {
    return false;
  }
}

export function deleteCookieValue(name: string, jar?: CookieJar): void {
  const activeJar = jar ?? (typeof document !== 'undefined' ? browserCookieJar : null);
  if (!activeJar) return;

  try {
    activeJar.set(
      `${name}=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax${secureSuffix()}`
    );
  } catch {
    // Ignore cookie removal errors
  }
}

function isValidScanRecord(item: unknown): item is ScanRecord {
  return (
    typeof item === 'object' &&
    item !== null &&
    typeof (item as ScanRecord).id === 'string' &&
    typeof (item as ScanRecord).className === 'string' &&
    typeof (item as ScanRecord).probability === 'number'
  );
}

function encodeHistoryTuples(records: ScanRecord[]): string {
  const slice = records.slice(0, MAX_HISTORY_ITEMS);
  for (let count = slice.length; count >= 0; count -= 1) {
    const tuples: CompactHistoryTuple[] = slice.slice(0, count).map((rec) => [
      rec.id,
      Math.floor((rec.timestamp || Date.now()) / 1000),
      rec.className,
      CATEGORY_TO_CODE[rec.categoryId] ?? 'x',
      Math.round(Math.max(0, Math.min(1, rec.probability)) * 10000),
      rec.source === 'camera' ? 'c' : 'i',
    ]);
    const serialized = JSON.stringify(tuples);
    if (encodeURIComponent(serialized).length <= MAX_COOKIE_BYTES) {
      return serialized;
    }
  }
  return '[]';
}

function decodeHistoryTuples(raw: string | null): ScanRecord[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const results: ScanRecord[] = [];
    for (const entry of parsed) {
      if (!Array.isArray(entry) || entry.length < 6) continue;
      const [id, tsSec, className, catCode, probBasisPts, srcCode] = entry as unknown[];
      if (
        typeof id !== 'string' ||
        typeof tsSec !== 'number' ||
        typeof className !== 'string' ||
        typeof catCode !== 'string' ||
        typeof probBasisPts !== 'number'
      ) {
        continue;
      }
      results.push({
        id,
        timestamp: tsSec * 1000,
        className,
        categoryId: CODE_TO_CATEGORY[catCode as CategoryCode] ?? 'other',
        probability: Math.max(0, Math.min(1, probBasisPts / 10000)),
        source: srcCode === 'c' ? 'camera' : 'image',
      });
    }
    return results;
  } catch {
    return [];
  }
}

export function loadHistory(storage?: Storage, cookieJar?: CookieJar): ScanRecord[] {
  const store = getStorage(storage);
  const jar = getCookieJar(cookieJar, storage);

  let fromStorage: ScanRecord[] = [];
  if (store) {
    try {
      const raw = store.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          fromStorage = parsed.filter(isValidScanRecord);
        }
      }
    } catch {
      fromStorage = [];
    }
  }

  const fromCookie = jar ? decodeHistoryTuples(readCookieValue(HISTORY_COOKIE_NAME, jar)) : [];

  if (fromStorage.length === 0 && fromCookie.length === 0) return [];

  const mergedById = new Map<string, ScanRecord>();
  for (const rec of [...fromCookie, ...fromStorage]) {
    if (!mergedById.has(rec.id)) {
      mergedById.set(rec.id, rec);
    }
  }

  return Array.from(mergedById.values())
    .sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0))
    .slice(0, MAX_HISTORY_ITEMS);
}

export function appendHistory(
  record: ScanRecord,
  storage?: Storage,
  cookieJar?: CookieJar
): ScanRecord[] {
  const current = loadHistory(storage, cookieJar).filter((entry) => entry.id !== record.id);
  const next = [record, ...current].slice(0, MAX_HISTORY_ITEMS);

  const store = getStorage(storage);
  if (store) {
    try {
      store.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }

  const jar = getCookieJar(cookieJar, storage);
  if (jar) {
    writeCookieValue(HISTORY_COOKIE_NAME, encodeHistoryTuples(next), jar);
  }

  return next;
}

export function clearHistory(storage?: Storage, cookieJar?: CookieJar): void {
  const store = getStorage(storage);
  if (store) {
    try {
      store.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  }

  const jar = getCookieJar(cookieJar, storage);
  if (jar) {
    deleteCookieValue(HISTORY_COOKIE_NAME, jar);
    deleteCookieValue(LAST_RESULT_COOKIE_NAME, jar);
  }
}

export function saveLastResult(result: SavedScanResult, cookieJar?: CookieJar): void {
  const activeJar = cookieJar ?? (typeof document !== 'undefined' ? browserCookieJar : null);
  if (!activeJar || result.predictions.length === 0) return;

  for (let count = Math.min(8, result.predictions.length); count >= 1; count -= 1) {
    const compact: CompactSavedResult = {
      s: result.source === 'camera' ? 'c' : 'i',
      t: Math.floor((result.timestamp || Date.now()) / 1000),
      p: result.predictions.slice(0, count).map((item) => [
        item.className,
        Number(Math.max(0, Math.min(1, item.probability)).toFixed(4)),
      ]),
    };
    const serialized = JSON.stringify(compact);
    if (writeCookieValue(LAST_RESULT_COOKIE_NAME, serialized, activeJar)) {
      return;
    }
  }
}

export function loadLastResult(cookieJar?: CookieJar): SavedScanResult | null {
  const activeJar = cookieJar ?? (typeof document !== 'undefined' ? browserCookieJar : null);
  if (!activeJar) return null;

  const raw = readCookieValue(LAST_RESULT_COOKIE_NAME, activeJar);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Partial<CompactSavedResult>;
    if (!parsed || !Array.isArray(parsed.p)) return null;
    const predictions: PredictionItem[] = [];
    for (const pair of parsed.p) {
      if (!Array.isArray(pair) || pair.length < 2) continue;
      const [className, probability] = pair;
      if (typeof className !== 'string' || typeof probability !== 'number') continue;
      predictions.push({ className, probability });
    }
    if (predictions.length === 0) return null;
    return {
      predictions,
      source: parsed.s === 'c' ? 'camera' : 'image',
      timestamp: typeof parsed.t === 'number' ? parsed.t * 1000 : Date.now(),
    };
  } catch {
    return null;
  }
}

export function clearLastResult(cookieJar?: CookieJar): void {
  deleteCookieValue(LAST_RESULT_COOKIE_NAME, cookieJar);
}

export function loadRawCookieJson<T>(name: string, cookieJar?: CookieJar): T | null {
  const raw = readCookieValue(name, cookieJar);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function saveRawCookieJson(name: string, value: unknown, cookieJar?: CookieJar): boolean {
  if (Array.isArray(value)) {
    for (let len = value.length; len >= 0; len -= 1) {
      const serialized = JSON.stringify(value.slice(0, len));
      if (writeCookieValue(name, serialized, cookieJar)) {
        return true;
      }
    }
    return false;
  }

  try {
    return writeCookieValue(name, JSON.stringify(value), cookieJar);
  } catch {
    return false;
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
