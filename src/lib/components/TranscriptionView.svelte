<script lang="ts">
    import { Upload, Zap, Settings, ChevronDown } from "lucide-svelte";
    import { transcriptionService } from "../services/transcription.service";
    import { browserModel, selectedLanguage } from "../stores/ui";
    import { WHISPER_LANGUAGES } from "../utils/languages";

    let fileInput: HTMLInputElement;
    let dragOver = $state(false);
    let showSettings = $state(false);

    const models = [
        { id: "onnx-community/whisper-tiny", name: "Tiny", size: "75MB" },
        { id: "onnx-community/whisper-base", name: "Base", size: "140MB" },
        { id: "onnx-community/whisper-small", name: "Small", size: "460MB" },
        { id: "openai/whisper-large-v3-turbo", name: "Turbo", size: "1.5GB" },
    ];

    const handleFileChange = async (e: Event) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) startTranscription(file);
    };

    const handleDrop = async (e: DragEvent) => {
        e.preventDefault();
        dragOver = false;
        const file = e.dataTransfer?.files[0];
        if (file) startTranscription(file);
    };

    const startTranscription = async (file: File) => {
        try {
            await transcriptionService.transcribe(
                file,
                $browserModel,
                $selectedLanguage,
            );
        } catch (err) {
            console.error("Transcription failed", err);
        }
    };
</script>

<div
    class="flex flex-col items-center justify-center min-h-[400px] w-full max-w-2xl mx-auto"
>
    <div class="text-center mb-12">
        <h1 class="text-4xl font-outfit font-black tracking-tight mb-2">
            Transcribe.
        </h1>
        <p class="text-base-content/40 font-medium tracking-tight">
            Private local AI. Your audio never leaves this browser.
        </p>
    </div>

    <!-- Drop Zone -->
    <div
        role="button"
        tabindex="0"
        class="group relative w-full aspect-square max-w-[280px] bg-base-200/30 hover:bg-base-200 border border-base-content/5 hover:border-primary/20 rounded-[2.5rem] p-8 transition-all duration-500 cursor-pointer flex flex-col items-center justify-center gap-6 {dragOver
            ? 'border-primary/40 bg-primary/5 text-primary'
            : ''}"
        on:click={() => fileInput.click()}
        on:dragover|preventDefault={() => (dragOver = true)}
        on:dragleave={() => (dragOver = false)}
        on:drop|preventDefault={handleDrop}
        on:keydown={(e) => e.key === "Enter" && fileInput.click()}
    >
        <div
            class="w-16 h-16 bg-base-100 rounded-2xl flex items-center justify-center shadow-sm group-hover:shadow-xl group-hover:scale-110 transition-all duration-500"
        >
            <Upload
                class="w-6 h-6 text-base-content/20 group-hover:text-primary transition-colors"
            />
        </div>
        <div class="text-center">
            <h3 class="text-lg font-outfit font-bold mb-0.5 opacity-80">
                Drop audio
            </h3>
            <p
                class="text-[9px] font-black uppercase tracking-[0.2em] opacity-30"
            >
                mp3, wav, m4a
            </p>
        </div>
        <input
            type="file"
            bind:this={fileInput}
            on:change={handleFileChange}
            accept="audio/*"
            class="hidden"
        />
    </div>

    <!-- Settings Controls (Directly Visible) -->
    <div class="mt-12 w-full max-w-[340px] flex flex-col gap-8">
        <div>
            <span
                class="text-[9px] font-black uppercase tracking-[0.3em] opacity-20 mb-4 block text-center"
                >AI Model</span
            >
            <div class="grid grid-cols-4 gap-2">
                {#each models as model}
                    <button
                        class="py-2.5 rounded-[1rem] border text-[9px] font-black uppercase tracking-tight transition-all {$browserModel ===
                        model.id
                            ? 'bg-primary/10 border-primary/30 text-primary'
                            : 'bg-base-200/30 border-base-content/5 opacity-40 hover:opacity-100'}"
                        on:click={() => ($browserModel = model.id)}
                    >
                        {model.name}
                    </button>
                {/each}
            </div>
        </div>

        <div>
            <span
                class="text-[9px] font-black uppercase tracking-[0.3em] opacity-20 mb-4 block text-center"
                >Source Language</span
            >
            <select
                class="select select-ghost select-sm w-full rounded-[1rem] bg-base-200/30 border-base-content/5 font-bold text-[10px] focus:bg-base-200/50 text-center"
                bind:value={$selectedLanguage}
            >
                <option value="auto">Auto Detect</option>
                {#each WHISPER_LANGUAGES as lang}
                    <option value={lang.code}>{lang.name}</option>
                {/each}
            </select>
        </div>
    </div>

    <!-- Subtle Feature Badges -->
    <div class="flex gap-12 mt-16 opacity-10">
        <Zap class="w-3 h-3 fill-current" />
        <Upload class="w-3 h-3" />
        <Zap class="w-3 h-3" />
    </div>
</div>
