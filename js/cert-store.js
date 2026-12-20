/* ==========================================================================
   Bandhavya I Y — Shared Certificate Storage (IndexedDB + localStorage fallback)
   Why IndexedDB? Browser localStorage only allows ~5 MB TOTAL, and base64 PDFs
   take ~2.6x their file size in UTF-16 storage — causing QuotaExceededError!
   IndexedDB stores 50+ MB of PDFs and high-res certificate images effortlessly.
   ========================================================================== */

(function (window) {
  const DB_NAME = 'bandhavya_portfolio_db';
  const DB_VERSION = 1;
  const STORE_NAME = 'certificates';
  const FALLBACK_KEY = 'bandhavya_certificates_v1';

  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!('indexedDB' in window) || !window.indexedDB) {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      try {
        const request = window.indexedDB.open(DB_NAME, DB_VERSION);
        request.onupgradeneeded = () => {
          const db = request.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          }
        };
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error || new Error('IndexedDB open failed'));
      } catch (err) {
        reject(err);
      }
    });
    return dbPromise;
  }

  function readFallback() {
    try {
      const raw = localStorage.getItem(FALLBACK_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeFallback(list) {
    localStorage.setItem(FALLBACK_KEY, JSON.stringify(list));
  }

  function sortNewestFirst(list) {
    return list.slice().sort((a, b) => (b.savedAt || 0) - (a.savedAt || 0));
  }

  async function migrateLegacyLocalStorage(db) {
    const legacy = readFallback();
    if (!legacy.length) return;
    await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      legacy.forEach((item, idx) => {
        if (item && item.id) {
          store.put({ ...item, savedAt: item.savedAt || Date.now() - idx });
        }
      });
      tx.oncomplete = () => {
        try {
          localStorage.removeItem(FALLBACK_KEY);
        } catch {
          // ignore
        }
        resolve();
      };
      tx.onerror = () => reject(tx.error);
    });
  }

  async function getAll() {
    try {
      const db = await openDB();
      await migrateLegacyLocalStorage(db);
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => resolve(sortNewestFirst(req.result || []));
        req.onerror = () => reject(req.error);
      });
    } catch {
      return sortNewestFirst(readFallback());
    }
  }

  async function save(entry) {
    const record = { ...entry, savedAt: entry.savedAt || Date.now() };
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
        tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
      });
      return { engine: 'IndexedDB', record };
    } catch (idbErr) {
      // Fallback to localStorage only if IndexedDB fails
      const existing = readFallback().filter((c) => c.id !== record.id);
      existing.unshift(record);
      try {
        writeFallback(existing);
        return { engine: 'localStorage', record };
      } catch {
        throw new Error(
          `Could not save certificate (${idbErr.message || 'storage quota exceeded'}). Try a smaller image or paste a Google Drive link.`
        );
      }
    }
  }

  async function remove(id) {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      const updated = readFallback().filter((c) => c.id !== id);
      writeFallback(updated);
    }
  }

  async function replaceAll(list) {
    const items = Array.isArray(list) ? list : [];
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        store.clear();
        items.forEach((item, idx) => {
          if (item && item.id) {
            store.put({ ...item, savedAt: item.savedAt || Date.now() - idx });
          }
        });
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      writeFallback(items);
    }
  }

  async function clear() {
    try {
      const db = await openDB();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      // ignore
    }
    try {
      localStorage.removeItem(FALLBACK_KEY);
    } catch {
      // ignore
    }
  }

  async function getEngineName() {
    try {
      await openDB();
      return 'IndexedDB';
    } catch {
      return 'localStorage';
    }
  }

  window.CertStore = { getAll, save, remove, replaceAll, clear, getEngineName };
})(window);
