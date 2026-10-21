import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';

let database: Promise<IDBDatabase> | undefined;
function webDatabase() {
  database ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('brief-private-state', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('state');
    request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
  });
  return database;
}
function nativeFiles(key: string) {
  const directory = new Directory(Paths.document, 'brief-state'); directory.create({ idempotent: true, intermediates: true });
  const name = encodeURIComponent(key);
  return { file: new File(directory, `${name}.json`), temp: new File(directory, `${name}.tmp`), backup: new File(directory, `${name}.bak`) };
}
export const durableStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') { const db = await webDatabase(); return new Promise((resolve, reject) => { const request = db.transaction('state').objectStore('state').get(key); request.onsuccess = () => resolve(request.result ?? null); request.onerror = () => reject(request.error); }); }
    const { file, temp, backup } = nativeFiles(key);
    for (const candidate of [file, temp, backup]) if (candidate.exists) {
      try { const value = await candidate.text(); JSON.parse(value); return value; } catch { /* A crash during a write leaves the last complete copy available. */ }
    }
    return null;
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') { const db = await webDatabase(); await new Promise<void>((resolve, reject) => { const transaction = db.transaction('state', 'readwrite'); transaction.objectStore('state').put(value, key); transaction.oncomplete = () => resolve(); transaction.onerror = () => reject(transaction.error); transaction.onabort = () => reject(transaction.error); }); return; }
    const { file, temp, backup } = nativeFiles(key);
    temp.write(value);
    if (file.exists) { if (backup.exists) backup.delete(); file.copy(backup); file.delete(); }
    temp.move(file);
  },
};
