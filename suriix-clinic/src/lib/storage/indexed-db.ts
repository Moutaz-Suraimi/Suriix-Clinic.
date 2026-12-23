/**
 * Phase 1 foundation for IndexedDB offline caching.
 * Full offline sync queues and conflict resolution will be implemented in a later phase.
 */

export const SURIIX_IDB_NAME = "suriix-clinic-local";
export const SURIIX_IDB_VERSION = 1;

export type LocalStoreName = "preferences" | "drafts" | "sync_queue";

export interface LocalRecord<T = unknown> {
  key: string;
  value: T;
  updatedAt: string;
}

export function isIndexedDBAvailable(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window;
}

export function openSuriixDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDBAvailable()) {
      reject(new Error("IndexedDB is not available in this environment."));
      return;
    }

    const request = window.indexedDB.open(SURIIX_IDB_NAME, SURIIX_IDB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      const stores: LocalStoreName[] = ["preferences", "drafts", "sync_queue"];
      for (const store of stores) {
        if (!db.objectStoreNames.contains(store)) {
          db.createObjectStore(store, { keyPath: "key" });
        }
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB."));
  });
}

export async function setLocalRecord<T>(
  storeName: LocalStoreName,
  key: string,
  value: T
): Promise<void> {
  const db = await openSuriixDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readwrite");
    const store = transaction.objectStore(storeName);
    const payload: LocalRecord<T> = {
      key,
      value,
      updatedAt: new Date().toISOString(),
    };
    const request = store.put(payload);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("Failed to write IndexedDB record."));
    transaction.oncomplete = () => db.close();
  });
}

export async function getLocalRecord<T>(
  storeName: LocalStoreName,
  key: string
): Promise<LocalRecord<T> | undefined> {
  const db = await openSuriixDB();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction(storeName, "readonly");
    const store = transaction.objectStore(storeName);
    const request = store.get(key);
    request.onsuccess = () => resolve(request.result as LocalRecord<T> | undefined);
    request.onerror = () => reject(request.error ?? new Error("Failed to read IndexedDB record."));
    transaction.oncomplete = () => db.close();
  });
}
