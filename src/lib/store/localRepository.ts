import type { DB } from '../types';
import type { Repository, SnapshotInfo } from './repository';

const DB_NAME = 'dzyn-cakes';
const LS_KEY = 'dzyn-db-fallback';
const MAX_SNAPSHOTS = 7;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('kv');
      db.createObjectStore('blobs');
      db.createObjectStore('snapshots');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(store: string, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => { db.close(); resolve(r ? (r.result as T) : undefined); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error); };
  });
}

export class LocalRepository implements Repository {
  async load(): Promise<DB | null> {
    try {
      const v = await tx<DB>('kv', 'readonly', (s) => s.get('db'));
      if (v) return v;
    } catch { /* fall through to localStorage */ }
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? (JSON.parse(raw) as DB) : null;
    } catch { return null; }
  }
  async save(db: DB) {
    try {
      await tx('kv', 'readwrite', (s) => { s.put(db, 'db'); });
    } catch {
      try { localStorage.setItem(LS_KEY, JSON.stringify(db)); } catch { /* storage full */ }
    }
  }
  async putBlob(id: string, blob: Blob) { await tx('blobs', 'readwrite', (s) => { s.put(blob, id); }); }
  async getBlob(id: string) { return tx<Blob>('blobs', 'readonly', (s) => s.get(id)); }
  async deleteBlob(id: string) { await tx('blobs', 'readwrite', (s) => { s.delete(id); }); }

  async saveSnapshot(db: DB) {
    const id = new Date().toISOString();
    await tx('snapshots', 'readwrite', (s) => { s.put(db, id); });
    const keys = ((await tx<IDBValidKey[]>('snapshots', 'readonly', (s) => s.getAllKeys())) || []).map(String).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_SNAPSHOTS))) {
      await tx('snapshots', 'readwrite', (s) => { s.delete(k); });
    }
  }
  async listSnapshots(): Promise<SnapshotInfo[]> {
    const keys = ((await tx<IDBValidKey[]>('snapshots', 'readonly', (s) => s.getAllKeys())) || []).map(String).sort().reverse();
    const out: SnapshotInfo[] = [];
    for (const k of keys) {
      const v = await tx<DB>('snapshots', 'readonly', (s) => s.get(k));
      out.push({ id: k, at: k, orders: v?.orders.length || 0 });
    }
    return out;
  }
  async loadSnapshot(id: string) { return (await tx<DB>('snapshots', 'readonly', (s) => s.get(id))) || null; }
  async clearAll() {
    for (const st of ['kv', 'blobs', 'snapshots']) await tx(st, 'readwrite', (s) => { s.clear(); });
    localStorage.removeItem(LS_KEY);
  }
}

export const repo: Repository = new LocalRepository();
