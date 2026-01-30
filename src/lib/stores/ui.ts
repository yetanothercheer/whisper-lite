import { writable, derived } from 'svelte/store';
import type { HistoryEntry, Segment } from '../services/storage.service';

const persisted = <T>(key: string, initialValue: T) => {
    if (typeof window === 'undefined') return writable(initialValue);

    let savedValue = initialValue;
    try {
        const saved = localStorage.getItem(`whisper_lite_${key}`);
        if (saved) savedValue = JSON.parse(saved);
    } catch (e) {
        console.warn(`Failed to parse storage for ${key}`, e);
    }

    const store = writable<T>(savedValue);

    store.subscribe(value => {
        localStorage.setItem(`whisper_lite_${key}`, JSON.stringify(value));
    });

    return store;
};

// UI State
export const activeTab = persisted<'transcribe' | 'history' | 'settings'>('tab', 'transcribe');
export const selectedLanguage = persisted<string>('lang', 'en');
export const browserModel = persisted<string>('browserModel', 'onnx-community/whisper-tiny');
export const selectedHistoryId = writable<string | null>(null);

// Global Data
export const historyEntries = writable<HistoryEntry[]>([]);

// Playback State
export const audioUrl = writable<string | null>(null);
export const currentTime = writable(0);

// Derived
export const currentSegmentText = derived(
    [writable<Segment[]>([]), currentTime], // Placeholder for actual segments store
    ([$segments, $currentTime]) => {
        const found = $segments.find(s => $currentTime >= s.startTime && $currentTime < s.endTime);
        return found ? found.text : '';
    }
);
