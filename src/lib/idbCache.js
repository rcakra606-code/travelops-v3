/**
 * Lightweight zero-dependency IndexedDB offline query cache for TravelOps V4 PWA.
 * Persists operational read data per userId and clears cleanly on sign-out.
 */

const DB_NAME = 'travelops_offline_db';
const DB_VERSION = 1;
const STORE_NAME = 'query_snapshots';

const PERSISTED_ROOT_KEYS = new Set([
  'tours',
  'documents',
  'hotels',
  'cruises',
  'telecoms',
  'world_atlas_50m'
]);

const openOfflineDb = () =>
  new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });

const shouldPersistQueryKey = (queryKey) => {
  if (!Array.isArray(queryKey) || queryKey[0] !== 'travelops') return false;
  return PERSISTED_ROOT_KEYS.has(queryKey[1]);
};

export async function persistOfflineCache(userId, queryClient) {
  if (!userId || !queryClient || typeof indexedDB === 'undefined') return;
  try {
    const queries = queryClient
      .getQueryCache()
      .getAll()
      .filter((q) => q.state.status === 'success' && q.state.data !== undefined && shouldPersistQueryKey(q.queryKey))
      .map((q) => ({
        queryKey: q.queryKey,
        data: q.state.data,
        dataUpdatedAt: q.state.dataUpdatedAt
      }));

    const db = await openOfflineDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({ userId, savedAt: Date.now(), queries }, 'active_workspace');
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {
    // Non-fatal in private browsing / restricted environments
  }
}

export async function hydrateOfflineCache(userId, queryClient) {
  if (!userId || !queryClient || typeof indexedDB === 'undefined') return 0;
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get('active_workspace');
    const snapshot = await new Promise((res, rej) => {
      req.onsuccess = () => res(req.result || null);
      req.onerror = () => rej(req.error);
    });
    db.close();

    if (!snapshot || snapshot.userId !== userId || !Array.isArray(snapshot.queries)) {
      return 0;
    }

    let hydrated = 0;
    snapshot.queries.forEach((entry) => {
      if (!entry?.queryKey || entry.data === undefined) return;
      const existing = queryClient.getQueryData(entry.queryKey);
      if (existing === undefined) {
        queryClient.setQueryData(entry.queryKey, entry.data, {
          updatedAt: entry.dataUpdatedAt || Date.now()
        });
        hydrated += 1;
      }
    });
    return hydrated;
  } catch {
    return 0;
  }
}

export async function clearOfflineCache() {
  if (typeof indexedDB === 'undefined') return;
  try {
    const db = await openOfflineDb();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete('active_workspace');
    await new Promise((res, rej) => {
      tx.oncomplete = res;
      tx.onerror = () => rej(tx.error);
    });
    db.close();
  } catch {
    // ignore cleanup failures
  }
}
