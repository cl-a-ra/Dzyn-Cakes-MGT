import type { DB } from '../types';

/**
 * Storage contract. The app only talks to this interface, so a Supabase (or any
 * remote) adapter with sync can later replace LocalRepository without touching UI code.
 */
export interface SnapshotInfo {
  id: string;
  at: string;
  orders: number;
  /** number of photos/documents stored in this copy */
  files?: number;
  /** photos/documents left out because they were too large for an automatic copy */
  filesSkipped?: number;
}

/** a stored photo/document as a base64 data URL, so it can live inside a JSON backup */
export type BlobMap = Record<string, string>;

export interface Repository {
  load(): Promise<DB | null>;
  save(db: DB): Promise<void>;
  putBlob(id: string, blob: Blob): Promise<void>;
  getBlob(id: string): Promise<Blob | undefined>;
  deleteBlob(id: string): Promise<void>;
  exportBlobs(ids: string[], maxBytes?: number): Promise<{ blobs: BlobMap; skipped: number }>;
  importBlobs(blobs: BlobMap): Promise<void>;
  saveSnapshot(db: DB): Promise<void>;
  listSnapshots(): Promise<SnapshotInfo[]>;
  loadSnapshot(id: string): Promise<DB | null>;
  clearAll(): Promise<void>;
}
