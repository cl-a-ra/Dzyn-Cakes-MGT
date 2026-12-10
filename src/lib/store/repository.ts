import type { DB } from '../types';

/**
 * Storage contract. The app only talks to this interface, so a Supabase (or any
 * remote) adapter with sync can later replace LocalRepository without touching UI code.
 */
export interface SnapshotInfo {
  id: string;
  at: string;
  orders: number;
}

export interface Repository {
  load(): Promise<DB | null>;
  save(db: DB): Promise<void>;
  putBlob(id: string, blob: Blob): Promise<void>;
  getBlob(id: string): Promise<Blob | undefined>;
  deleteBlob(id: string): Promise<void>;
  saveSnapshot(db: DB): Promise<void>;
  listSnapshots(): Promise<SnapshotInfo[]>;
  loadSnapshot(id: string): Promise<DB | null>;
  clearAll(): Promise<void>;
}
