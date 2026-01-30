import { pipeline, env } from '@huggingface/transformers';

// Configuration for the worker
env.allowLocalModels = false;
env.useBrowserCache = true;
env.allowRemoteModels = true;
// Some environments have issues with the default proxy detection
if (env?.backends?.onnx?.wasm) {
    (env.backends.onnx.wasm as any).proxy = false;
}

let transcriber: any = null;

self.onmessage = async (e) => {
    const { action, audio, model, language, subtask } = e.data;

    if (action === 'load') {
        try {
            self.postMessage({ status: 'loading', message: `Initializing ${model}...` });

            // Large-V3-Turbo performs best with fp16 on WebGPU
            const modelParams: any = {
                device: 'webgpu',
                dtype: model.includes('turbo') ? 'fp16' : 'fp32'
            };

            try {
                transcriber = await pipeline('automatic-speech-recognition', model, modelParams);
                self.postMessage({ status: 'ready' });
            } catch (gpuErr) {
                console.warn("WebGPU initialization failed, falling back to WASM/CPU", gpuErr);
                self.postMessage({ status: 'loading', message: `Falling back to CPU for ${model}...` });

                // For CPU fallback, we specify dtype: 'q8' (8-bit quantization) to save memory
                transcriber = await pipeline('automatic-speech-recognition', model, {
                    device: 'wasm',
                    dtype: 'q8',
                });
                self.postMessage({ status: 'ready' });
            }
        } catch (err: any) {
            console.error("Critical model loading error:", err);
            self.postMessage({
                status: 'error',
                error: `Failed to load ${model}: ${err.message}. This is likely a network error or the model is too large for your browser's RAM.`
            });
        }
    } else if (action === 'transcribe') {
        if (!transcriber) {
            self.postMessage({ status: 'error', error: 'Model not loaded' });
            return;
        }

        try {
            const isEnglishOnly = model.endsWith('.en');

            if (!isEnglishOnly) {
                const patch = (obj: any) => {
                    if (!obj) return;
                    obj.is_multilingual = true;
                    if (obj.config) obj.config.is_multilingual = true;
                    if (obj.generation_config) obj.generation_config.is_multilingual = true;
                };

                patch(transcriber.model);
                patch(transcriber.tokenizer);
                patch(transcriber.processor);
                patch(transcriber.processor?.feature_extractor);

                if (transcriber.model?.generation_config) {
                    transcriber.model.generation_config.is_multilingual = true;
                }
            }

            const generationParams: any = {
                chunk_length_s: 30,
                stride_length_s: 5,
                return_timestamps: true,
                callback_function: (p: any) => {
                    if (p.status === 'progress') {
                        self.postMessage({
                            status: 'progress',
                            progress: p.progress,
                            partialResult: p.chunks
                        });
                    }
                }
            };

            if (!isEnglishOnly) {
                if (language && language !== 'auto') {
                    generationParams.language = language;
                } else {
                    generationParams.language = null;
                }
                generationParams.task = subtask || 'transcribe';
            }

            const result = await transcriber(audio, generationParams);
            self.postMessage({ status: 'complete', result });

        } catch (err: any) {
            console.error("Critical Engine Error:", err);
            self.postMessage({ status: 'error', error: `AI Engine Crash: ${err.message}` });
        }
    }
};
