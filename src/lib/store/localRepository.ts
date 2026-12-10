import type { DB } from '../types';
import type { BlobMap, Repository, SnapshotInfo } from './repository';

const DB_NAME = 'dzyn-cakes';
const LS_KEY = 'dzyn-db-fallback';
const MAX_SNAPSHOTS = 7;
/** automatic daily copies include photos/documents only when they total less than this */
const MAX_SNAPSHOT_FILE_BYTES = 25 * 1024 * 1024;

const toDataUrl = (b: Blob) => new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(r.error); r.readAsDataURL(b); });
const fromDataUrl = async (u: string) => (await fetch(u)).blob();

interface SnapshotRecord { db: DB; blobs?: BlobMap; skipped?: number }
const isRecord = (v: unknown): v is SnapshotRecord => !!v && typeof v === 'object' && 'db' in (v as object) && !('orders' in (v as object));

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

  async exportBlobs(ids: string[], maxBytes = Infinity) {
    const found: { id: string; b: Blob }[] = [];
    let total = 0;
    for (const id of ids) { const b = await this.getBlob(id); if (b) { found.push({ id, b }); total += b.size; } }
    if (total > maxBytes) return { blobs: {}, skipped: found.length };
    const blobs: BlobMap = {};
    for (const f of found) blobs[f.id] = await toDataUrl(f.b);
    return { blobs, skipped: 0 };
  }
  async importBlobs(blobs: BlobMap) {
    for (const [id, url] of Object.entries(blobs || {})) { if (typeof url === 'string' && url.startsWith('data:')) await this.putBlob(id, await fromDataUrl(url)); }
  }

  async saveSnapshot(db: DB) {
    const id = new Date().toISOString();
    const ids = [...db.gallery, ...db.documents].map((x) => x.id);
    let rec: SnapshotRecord = { db };
    try { const { blobs, skipped } = await this.exportBlobs(ids, MAX_SNAPSHOT_FILE_BYTES); rec = { db, blobs, skipped }; } catch { /* keep the data-only copy */ }
    await tx('snapshots', 'readwrite', (s) => { s.put(rec, id); });
    const keys = ((await tx<IDBValidKey[]>('snapshots', 'readonly', (s) => s.getAllKeys())) || []).map(String).sort();
    for (const k of keys.slice(0, Math.max(0, keys.length - MAX_SNAPSHOTS))) {
      await tx('snapshots', 'readwrite', (s) => { s.delete(k); });
    }
  }
  async listSnapshots(): Promise<SnapshotInfo[]> {
    const keys = ((await tx<IDBValidKey[]>('snapshots', 'readonly', (s) => s.getAllKeys())) || []).map(String).sort().reverse();
    const out: SnapshotInfo[] = [];
    for (const k of keys) {
      const v = await tx<DB | SnapshotRecord>('snapshots', 'readonly', (s) => s.get(k));
      const d = isRecord(v) ? v.db : (v as DB | undefined);
      out.push({ id: k, at: k, orders: d?.orders.length || 0, files: isRecord(v) ? Object.keys(v.blobs || {}).length : 0, filesSkipped: isRecord(v) ? v.skipped || 0 : 0 });
    }
    return out;
  }
  /** returns the saved data and puts any photos/documents saved with it back into storage */
  async loadSnapshot(id: string) {
    const v = await tx<DB | SnapshotRecord>('snapshots', 'readonly', (s) => s.get(id));
    if (!v) return null;
    if (isRecord(v)) { if (v.blobs) await this.importBlobs(v.blobs); return v.db; }
    return v as DB;
  }
  async clearAll() {
    for (const st of ['kv', 'blobs', 'snapshots']) await tx(st, 'readwrite', (s) => { s.clear(); });
    localStorage.removeItem(LS_KEY);
  }
}

export const repo: Repository = new LocalRepository();
