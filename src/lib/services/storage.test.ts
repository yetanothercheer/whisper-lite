import { describe, it, expect, beforeEach } from 'vitest';
import { StorageService, type HistoryEntry } from './storage.service';

describe('StorageService', () => {
    let service: StorageService;

    beforeEach(async () => {
        service = new StorageService();
        await service.init();
    });

    it('should save and retrieve an entry', async () => {
        const entry: HistoryEntry = {
            id: 'test-1',
            timestamp: new Date().toISOString(),
            model: 'tiny',
            language: 'en',
            file_name: 'test.wav',
            text: 'Hello',
            segments: []
        };

        await service.saveEntry(entry);
        const retrieved = await service.getEntry('test-1');
        expect(retrieved).toEqual(entry);
    });

    it('should save and retrieve audio data', async () => {
        const entry: HistoryEntry = {
            id: 'test-2',
            timestamp: new Date().toISOString(),
            model: 'tiny',
            language: 'en',
            file_name: 'test.wav',
            text: 'Hello',
            segments: []
        };
        const data = new Uint8Array([1, 2, 3]);

        await service.saveEntry(entry, data as any);
        const retrievedAudio = await service.getAudio('test-2');
        expect(retrievedAudio).toBeDefined();
        // Since we are using fake-indexeddb, it might return the original object or a copy
        expect(new Uint8Array(retrievedAudio as any)).toEqual(data);
    });

    it('should delete an entry', async () => {
        const entry: HistoryEntry = { id: 'test-3', text: 'bye' } as any;
        await service.saveEntry(entry);

        await service.deleteEntry('test-3');
        const retrieved = await service.getEntry('test-3');
        expect(retrieved).toBeUndefined();
    });
});
