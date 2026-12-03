/**
 * Trvalé úložiště: IndexedDB (databáze „kodex“, úložiště „kv“),
 * při nedostupnosti záloha do localStorage.
 */
const DB_NAME = 'kodex';
const STORE = 'kv';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB není k dispozici'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function lsKey(key: string) {
  return `kodex:${key}`;
}

export async function loadValue<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDb();
    const v = await new Promise<unknown>((resolve, reject) => {
      const req = db.transaction(STORE, 'readonly').objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return (v as T) ?? fallback;
  } catch {
    try {
      const raw = localStorage.getItem(lsKey(key));
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  }
}

export async function saveValue<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    try {
      localStorage.setItem(lsKey(key), JSON.stringify(value));
    } catch {
      /* úložiště není k dispozici – data zůstanou jen v paměti */
    }
  }
}

/* ------------------------------------------------------------------ */
/* Export / import                                                     */
/* ------------------------------------------------------------------ */

export interface Backup<W, C> {
  app: 'kodex';
  version: 1;
  exportedAt: string;
  world: W[];
  characters: C[];
}

export function makeBackup<W, C>(world: W[], characters: C[]): Backup<W, C> {
  return { app: 'kodex', version: 1, exportedAt: new Date().toISOString(), world, characters };
}

export function parseBackup<W, C>(text: string): Backup<W, C> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Soubor není platný JSON.');
  }
  const d = data as Partial<Backup<W, C>>;
  if (!d || d.app !== 'kodex' || !Array.isArray(d.world) || !Array.isArray(d.characters)) {
    throw new Error('Soubor nevypadá jako záloha Kodexu.');
  }
  return d as Backup<W, C>;
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
