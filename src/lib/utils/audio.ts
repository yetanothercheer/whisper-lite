export function formatTime(ms: number): string {
    const s = Math.floor(ms / 1000);
    const m = Math.floor(s / 60);
    const rs = s % 60;
    return `${m}:${rs.toString().padStart(2, "0")}`;
}

/**
 * Converts audio file/blob to the 16kHz Float32Array required by Whisper models
 */
export async function prepareAudioForModels(audioData: Blob | File): Promise<Float32Array> {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({
        sampleRate: 16000,
    });

    const arrayBuffer = await audioData.arrayBuffer();
    const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

    // If stereo, convert to mono by averaging channels
    let float32Array: Float32Array;
    if (audioBuffer.numberOfChannels > 1) {
        const left = audioBuffer.getChannelData(0);
        const right = audioBuffer.getChannelData(1);
        float32Array = new Float32Array(left.length);
        for (let i = 0; i < left.length; ++i) {
            float32Array[i] = (left[i] + right[i]) / 2;
        }
    } else {
        float32Array = audioBuffer.getChannelData(0);
    }

    await audioContext.close();
    return float32Array;
}
