import { writable, get } from 'svelte/store';
import WhisperWorker from '../whisper.worker?worker';
import { prepareAudioForModels } from '../utils/audio';
import { storageService, type HistoryEntry } from './storage.service';

export interface Segment {
    startTime: number;
    endTime: number;
    text: string;
    translations?: Record<string, string>;
}

export interface TranscriptionState {
    isTranscribing: boolean;
    progress: number;
    segments: Segment[];
    resultText: string;
    modelLoaded: string | null;
    isModelLoading: boolean;
    error: string | null;
    currentHistoryId: string | null;
}

const initialState: TranscriptionState = {
    isTranscribing: false,
    progress: 0,
    segments: [],
    resultText: '',
    modelLoaded: null,
    isModelLoading: false,
    error: null,
    currentHistoryId: null
};

export class TranscriptionService {
    public state = writable<TranscriptionState>(initialState);
    private worker: Worker | null = null;

    constructor(private WorkerClass = WhisperWorker) { }

    private getWorker() {
        if (!this.worker) {
            this.worker = new this.WorkerClass();
        }
        return this.worker;
    }

    async loadModel(modelName: string): Promise<void> {
        this.state.update(s => ({ ...s, isModelLoading: true, error: null }));
        const w = this.getWorker();

        return new Promise((resolve, reject) => {
            const handleMessage = (e: MessageEvent) => {
                const { status, error } = e.data;
                if (status === 'ready') {
                    this.state.update(s => ({ ...s, modelLoaded: modelName, isModelLoading: false }));
                    w.removeEventListener('message', handleMessage);
                    resolve();
                } else if (status === 'error') {
                    this.state.update(s => ({ ...s, isModelLoading: false, error }));
                    w.removeEventListener('message', handleMessage);
                    reject(new Error(error));
                }
            };
            w.addEventListener('message', handleMessage);
            w.postMessage({ action: 'load', model: modelName });
        });
    }

    async transcribe(file: File, modelName: string, language: string = 'en'): Promise<void> {
        this.state.update(s => ({
            ...s,
            isTranscribing: true,
            progress: 0,
            segments: [],
            resultText: '',
            error: null,
            currentHistoryId: null
        }));

        try {
            const audioData = await prepareAudioForModels(file);
            const w = this.getWorker();

            const currentState = get(this.state);
            if (currentState.modelLoaded !== modelName) {
                await this.loadModel(modelName);
            }

            return new Promise((resolve, reject) => {
                const handleMessage = (e: MessageEvent) => {
                    const { status, progress, result, error, partialResult } = e.data;

                    if (status === 'progress') {
                        this.state.update(s => {
                            const newState = { ...s, progress };
                            if (partialResult) {
                                const partialSegments = partialResult.map((chunk: any) => ({
                                    startTime: Math.round(chunk.timestamp[0] * 1000),
                                    endTime: Math.round(chunk.timestamp[1] * 1000),
                                    text: chunk.text
                                }));
                                newState.segments = partialSegments;
                                newState.resultText = partialSegments.map((seg: any) => seg.text).join(' ');
                            }
                            return newState;
                        });
                    } else if (status === 'complete') {
                        const id = `txn_${Date.now()}`;
                        const finalSegments = result.chunks.map((chunk: any) => ({
                            startTime: Math.round(chunk.timestamp[0] * 1000),
                            endTime: Math.round(chunk.timestamp[1] * 1000),
                            text: chunk.text
                        }));

                        const entry: HistoryEntry = {
                            id,
                            timestamp: new Date().toISOString(),
                            model: modelName,
                            language: language,
                            file_name: file.name,
                            text: result.text,
                            segments: finalSegments
                        };

                        // Async save to storage
                        storageService.saveEntry(entry, file);

                        this.state.update(s => ({
                            ...s,
                            isTranscribing: false,
                            progress: 100,
                            resultText: result.text,
                            segments: finalSegments,
                            currentHistoryId: id
                        }));

                        w.removeEventListener('message', handleMessage);
                        resolve();
                    } else if (status === 'error') {
                        this.state.update(s => ({ ...s, isTranscribing: false, error }));
                        w.removeEventListener('message', handleMessage);
                        reject(new Error(error));
                    }
                };

                w.addEventListener('message', handleMessage);
                w.postMessage({
                    action: 'transcribe',
                    audio: audioData,
                    model: modelName,
                    language
                });
            });
        } catch (err: any) {
            this.state.update(s => ({ ...s, isTranscribing: false, error: err.message }));
            throw err;
        }
    }

    reset() {
        this.state.set(initialState);
    }
}

export const transcriptionService = new TranscriptionService();
