import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TranscriptionService } from './transcription.service';
import { get } from 'svelte/store';

// Mock audio preparation
vi.mock('../utils/audio', () => ({
    prepareAudioForModels: vi.fn().mockResolvedValue(new Float32Array(100))
}));

// Mock Worker
class MockWorker {
    onmessage: any;
    postMessage = vi.fn((data) => {
        if (data.action === 'load') {
            setTimeout(() => {
                this.onmessage({ data: { status: 'ready' } });
            }, 0);
        } else if (data.action === 'transcribe') {
            setTimeout(() => {
                this.onmessage({ data: { status: 'progress', progress: 50 } });
                this.onmessage({
                    data: {
                        status: 'complete',
                        result: { text: 'Hello world', chunks: [{ timestamp: [0, 1], text: 'Hello world' }] }
                    }
                });
            }, 0);
        }
    });
    addEventListener = vi.fn((type, handler) => {
        this.onmessage = handler;
    });
    removeEventListener = vi.fn();
}

describe('TranscriptionService', () => {
    let service: TranscriptionService;

    beforeEach(() => {
        service = new TranscriptionService(MockWorker as any);
    });

    it('should initialize with default state', () => {
        const state = get(service.state);
        expect(state.isTranscribing).toBe(false);
        expect(state.progress).toBe(0);
        expect(state.segments).toEqual([]);
    });

    it('should load model correctly', async () => {
        await service.loadModel('test-model');
        const state = get(service.state);
        expect(state.modelLoaded).toBe('test-model');
        expect(state.isModelLoading).toBe(false);
    });

    it('should transcribe audio', async () => {
        const file = new File([''], 'test.wav', { type: 'audio/wav' });
        await service.transcribe(file, 'test-model');

        const state = get(service.state);
        expect(state.isTranscribing).toBe(false);
        expect(state.progress).toBe(100);
        expect(state.resultText).toBe('Hello world');
        expect(state.segments).toHaveLength(1);
    });
});
