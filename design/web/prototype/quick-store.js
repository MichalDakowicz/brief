let db;
export async function initStore() {
  db = await new Promise((resolve, reject) => {
    const request = indexedDB.open('brief.quick-dump.prototype.v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('data', { keyPath: 'id' });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
export function save(id, value) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('data', 'readwrite');
    transaction.objectStore('data').put({ id, value });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}
export function read(id) {
  return new Promise((resolve, reject) => {
    const request = db.transaction('data').objectStore('data').get(id);
    request.onsuccess = () => resolve(request.result?.value);
    request.onerror = () => reject(request.error);
  });
}
export function addRecords(records, clearDraft = true) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('data', 'readwrite'),
      store = transaction.objectStore('data');
    records.forEach((record) => store.add({ id: record.id, value: record }));
    if (clearDraft) store.put({ id: 'draft', value: null });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}
export function undoRecords(ids, draft) {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('data', 'readwrite'),
      store = transaction.objectStore('data');
    ids.forEach((id) => store.delete(id));
    store.put({ id: 'draft', value: draft });
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
}
export function allRecords() {
  return new Promise((resolve, reject) => {
    const request = db.transaction('data').objectStore('data').getAll();
    request.onsuccess = () =>
      resolve(
        request.result
          .filter((row) => row.id.startsWith('brief:'))
          .map((row) => row.value)
          .sort((a, b) => a.created - b.created),
      );
    request.onerror = () => reject(request.error);
  });
}
export function flushQueue() {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('data', 'readwrite'),
      store = transaction.objectStore('data');
    const request = store.getAll();
    let count = 0;
    request.onsuccess = () =>
      request.result
        .sort((a, b) => (a.value?.created || 0) - (b.value?.created || 0))
        .forEach((row) => {
          if (row.id.startsWith('brief:') && row.value.status === 'waiting') {
            row.value.status = 'landed';
            store.put(row);
            count++;
          }
        });
    transaction.oncomplete = () => resolve(count);
    transaction.onerror = () => reject(transaction.error);
  });
}
