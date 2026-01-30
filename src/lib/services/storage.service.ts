export interface Segment {
    startTime: number;
    endTime: number;
    text: string;
    translations?: Record<string, string>;
}

export interface HistoryEntry {
    id: string;
    timestamp: string;
    model: string;
    language: string;
    file_name: string;
    text: string;
    segments: Segment[];
}

const DB_NAME = 'WhisperLite';
const DB_VERSION = 1;
const STORE_HISTORY = 'history';
const STORE_AUDIO = 'audio';

export class StorageService {
    private db: IDBDatabase | null = null;

    async init(): Promise<void> {
        if (this.db) return;

        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = (event.target as IDBOpenDBRequest).result;
                if (!db.objectStoreNames.contains(STORE_HISTORY)) {
                    db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
                }
                if (!db.objectStoreNames.contains(STORE_AUDIO)) {
                    db.createObjectStore(STORE_AUDIO, { keyPath: 'id' });
                }
            };
        });
    }

    private async ensureDB() {
        if (!this.db) await this.init();
        if (!this.db) throw new Error('Database not initialized');
    }

    async saveEntry(entry: HistoryEntry, audioBlob?: Blob): Promise<void> {
        await this.ensureDB();
        const tx = this.db!.transaction([STORE_HISTORY, STORE_AUDIO], 'readwrite');

        const historyStore = tx.objectStore(STORE_HISTORY);
        historyStore.put(entry);

        if (audioBlob) {
            const audioStore = tx.objectStore(STORE_AUDIO);
            audioStore.put({ id: entry.id, blob: audioBlob });
        }

        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }

    async getAllEntries(): Promise<HistoryEntry[]> {
        await this.ensureDB();
        return new Promise((resolve, reject) => {
            const tx = this.db!.transaction(STORE_HISTORY, 'readonly');
            const store = tx.objectStore(STORE_HISTORY);
            const request = store.getAll();
            request.onsuccess = () => {
                const entries = request.result as HistoryEntry[];
                resolve(entries.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()));
            };
            request.onerror = () => reject(request.error);
        });
    }

    async getEntry(id: string): Promise<HistoryEntry | undefined> {
        await this.ensureDB();
        return new Promise((resolve, reject) => {
            const tx = this.db!.transaction(STORE_HISTORY, 'readonly');
            const store = tx.objectStore(STORE_HISTORY);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAudio(id: string): Promise<Blob | undefined> {
        await this.ensureDB();
        return new Promise((resolve, reject) => {
            const tx = this.db!.transaction(STORE_AUDIO, 'readonly');
            const store = tx.objectStore(STORE_AUDIO);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result?.blob);
            request.onerror = () => reject(request.error);
        });
    }

    async deleteEntry(id: string): Promise<void> {
        await this.ensureDB();
        const tx = this.db!.transaction([STORE_HISTORY, STORE_AUDIO], 'readwrite');
        tx.objectStore(STORE_HISTORY).delete(id);
        tx.objectStore(STORE_AUDIO).delete(id);
        return new Promise((resolve, reject) => {
            tx.oncomplete = () => resolve();
            tx.onerror = () => reject(tx.error);
        });
    }
}

export const storageService = new StorageService();
