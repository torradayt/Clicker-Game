/* ============================================================
   Local-first persistence: IndexedDB for projects + binary
   assets, with graceful fallbacks. Nothing leaves the device.
   ============================================================ */

import type { BoardProject, SaveSummary } from '../types';

const DB_NAME = 'boardify';
const DB_VERSION = 1;
const PROJECTS = 'projects';
const BLOBS = 'blobs';
const META = 'meta';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(PROJECTS)) db.createObjectStore(PROJECTS, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(BLOBS)) db.createObjectStore(BLOBS);
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function tx<T>(store: string, mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest | void): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const t = db.transaction(store, mode);
    const s = t.objectStore(store);
    let request: IDBRequest | void;
    try { request = run(s); } catch (e) { reject(e); return; }
    t.oncomplete = () => resolve(request ? request.result as T : (undefined as T));
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

export async function saveProject(project: BoardProject, thumbnail?: string): Promise<void> {
  await tx(PROJECTS, 'readwrite', (s) => s.put({ ...project, __thumbnail: thumbnail ?? null }));
  await tx(META, 'readwrite', (s) => s.put(project.id, 'lastProject'));
}

export async function loadProject(id: string): Promise<BoardProject | null> {
  const rec = await tx<any>(PROJECTS, 'readonly', (s) => s.get(id));
  if (!rec) return null;
  const { __thumbnail, ...project } = rec;
  return project as BoardProject;
}

export async function lastProjectId(): Promise<string | null> {
  try {
    const id = await tx<string>(META, 'readonly', (s) => s.get('lastProject'));
    return id || null;
  } catch {
    return null;
  }
}

export async function listProjects(): Promise<SaveSummary[]> {
  const all = await tx<any[]>(PROJECTS, 'readonly', (s) => s.getAll());
  return (all ?? [])
    .map((p) => ({
      id: p.id,
      name: p.name,
      subtitle: p.subtitle,
      updatedAt: p.updatedAt,
      thumbnail: p.__thumbnail ?? undefined,
      count: (p.elements?.length ?? 0),
    }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function deleteProject(id: string): Promise<void> {
  await tx(PROJECTS, 'readwrite', (s) => s.delete(id));
}

export async function putBlob(key: string, blob: Blob): Promise<void> {
  await tx(BLOBS, 'readwrite', (s) => s.put(blob, key));
}

export async function getBlob(key: string): Promise<Blob | null> {
  const b = await tx<Blob>(BLOBS, 'readonly', (s) => s.get(key));
  return b ?? null;
}

export async function deleteBlob(key: string): Promise<void> {
  await tx(BLOBS, 'readwrite', (s) => s.delete(key));
}

/** Autosave helper with debounce + status callback. */
export function createAutosave(save: (p: BoardProject) => Promise<void>, onStatus: (s: 'saving' | 'saved') => void, delay = 900) {
  let timer: number | null = null;
  let pending: BoardProject | null = null;
  let busy = false;
  const flush = async () => {
    if (!pending || busy) return;
    busy = true;
    const p = pending;
    pending = null;
    onStatus('saving');
    try { await save(p); } catch (e) { console.warn('save failed', e); }
    busy = false;
    if (pending) void flush();
    else onStatus('saved');
  };
  return {
    queue(project: BoardProject) {
      pending = project;
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => { timer = null; void flush(); }, delay);
    },
    async now(project: BoardProject) {
      pending = project;
      if (timer) { window.clearTimeout(timer); timer = null; }
      await flush();
    },
  };
}

export function storageAvailable(): boolean {
  try {
    return typeof indexedDB !== 'undefined';
  } catch {
    return false;
  }
}
