<script lang="ts">
    import { onMount } from "svelte";
    import {
        Play,
        Pause,
        Download,
        Globe,
        Trash2,
        ArrowLeft,
        Loader2,
    } from "lucide-svelte";
    import {
        transcriptionService,
        type TranscriptionState,
    } from "../services/transcription.service";
    import {
        storageService,
        type HistoryEntry,
    } from "../services/storage.service";
    import { translationService } from "../services/translation.service";
    import { DEEPL_LANGUAGES } from "../utils/languages";
    import {
        activeTab,
        currentTime,
        audioUrl,
        selectedHistoryId,
    } from "../stores/ui";
    import { formatTime } from "../utils/audio";

    let { historyId = null } = $props<{ historyId?: string | null }>();

    let transcriptionState = $state<TranscriptionState>({
        isTranscribing: false,
        progress: 0,
        segments: [],
        resultText: "",
        modelLoaded: null,
        isModelLoading: false,
        error: null,
        currentHistoryId: null,
    });

    let audio: HTMLAudioElement;
    let isPlaying = $state(false);
    let duration = $state(0);
    let isTranslating = $state<string | null>(null);
    let langSearch = $state("");

    const filteredLanguages = $derived(
        DEEPL_LANGUAGES.filter((l) =>
            l.name.toLowerCase().includes(langSearch.toLowerCase()),
        ),
    );

    $effect(() => {
        const unsubscribe = transcriptionService.state.subscribe((s) => {
            transcriptionState = s;
        });
        return unsubscribe;
    });

    $effect(() => {
        if (audio) {
            if (isPlaying) audio.play();
            else audio.pause();
        }
    });

    onMount(async () => {
        if (historyId) {
            const entry = await storageService.getEntry(historyId);
            if (entry) {
                transcriptionState.segments = entry.segments;
                transcriptionState.resultText = entry.text;

                const blob = await storageService.getAudio(historyId);
                if (blob) {
                    $audioUrl = URL.createObjectURL(blob);
                }
            }
        }
    });

    const togglePlay = () => (isPlaying = !isPlaying);

    const handleTimeUpdate = () => {
        $currentTime = audio.currentTime * 1000;
    };

    const handleLoadedMetadata = () => {
        duration = audio.duration * 1000;
    };

    const handleTranslate = async (targetLang: string) => {
        if (isTranslating) return;
        isTranslating = targetLang;
        try {
            const texts = transcriptionState.segments.map((s) => s.text);
            const translations = await translationService.translate(
                texts,
                targetLang,
            );

            transcriptionState.segments = transcriptionState.segments.map(
                (seg, i) => ({
                    ...seg,
                    translations: {
                        ...(seg.translations || {}),
                        [targetLang]: translations[i],
                    },
                }),
            );

            // Save back to storage if we have a history ID
            if (historyId) {
                const entry = await storageService.getEntry(historyId);
                if (entry) {
                    entry.segments = transcriptionState.segments;
                    await storageService.saveEntry(entry);
                }
            }
        } catch (err) {
            console.error("Translation failed", err);
        } finally {
            isTranslating = null;
        }
    };

    const goBack = () => {
        $selectedHistoryId = null;
        transcriptionService.reset();
        $activeTab = "transcribe";
    };

    const seek = (time: number) => {
        if (audio) {
            audio.currentTime = time / 1000;
            $currentTime = time;
        }
    };

    const exportText = () => {
        const blob = new Blob([transcriptionState.resultText], {
            type: "text/plain",
        });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `transcription-${Date.now()}.txt`;
        a.click();
        URL.revokeObjectURL(url);
    };
</script>

<div class="flex flex-col h-full bg-base-100 overflow-hidden">
    <!-- Clean Header -->
    <div
        class="py-12 flex items-center justify-between border-b border-base-content/5"
    >
        <div class="flex items-center gap-6">
            <button
                class="btn btn-ghost btn-circle btn-sm bg-base-200/50 hover:bg-base-200"
                on:click={goBack}
            >
                <ArrowLeft class="w-4 h-4 opacity-50" />
            </button>
            <div>
                <h2 class="text-3xl font-outfit font-black tracking-tighter">
                    {transcriptionState.isTranscribing
                        ? "Processing..."
                        : "Transcript."}
                </h2>
                <p
                    class="text-[10px] font-black uppercase tracking-[0.2em] opacity-20"
                >
                    {transcriptionState.isTranscribing
                        ? "Local AI is thinking"
                        : "Transcription complete"}
                </p>
            </div>
        </div>

        <div class="flex gap-1">
            <div class="dropdown dropdown-end">
                <button
                    class="btn btn-ghost btn-sm gap-2 rounded-xl font-bold tracking-tight opacity-50 hover:opacity-100"
                    disabled={isTranslating !== null}
                >
                    {#if isTranslating}
                        <Loader2 class="w-4 h-4 animate-spin text-primary" />
                    {:else}
                        <Globe class="w-4 h-4" />
                    {/if}
                    Translate
                </button>
                <div
                    tabindex="0"
                    class="dropdown-content z-[10] p-4 shadow-2xl bg-base-200 rounded-2xl w-64 mt-2 border border-base-content/10 flex flex-col gap-3"
                >
                    <input
                        type="text"
                        placeholder="Search..."
                        class="input input-sm input-bordered rounded-xl w-full bg-base-100"
                        bind:value={langSearch}
                    />
                    <ul
                        class="menu p-0 max-h-64 overflow-y-auto custom-scrollbar flex-nowrap gap-1"
                    >
                        {#each filteredLanguages as lang}
                            <li>
                                <button
                                    class="rounded-xl text-xs py-2"
                                    on:click={() => handleTranslate(lang.code)}
                                >
                                    {lang.name}
                                </button>
                            </li>
                        {/each}
                    </ul>
                </div>
            </div>
            <button
                class="btn btn-ghost btn-sm btn-square rounded-xl opacity-30 hover:opacity-100"
                on:click={exportText}
            >
                <Download class="w-4 h-4" />
            </button>
        </div>
    </div>

    <!-- Main Text Flow -->
    <div class="flex-1 overflow-y-auto custom-scrollbar pt-12 pb-32">
        <div class="max-w-2xl mx-auto space-y-16">
            {#each transcriptionState.segments as segment}
                <div
                    role="button"
                    tabindex="0"
                    class="group relative transition-all duration-500 {Math.abs(
                        $currentTime - segment.startTime,
                    ) < 500
                        ? 'opacity-100'
                        : 'opacity-40 hover:opacity-100'}"
                    on:click={() => seek(segment.startTime)}
                    on:keydown={(e) =>
                        e.key === "Enter" && seek(segment.startTime)}
                >
                    <div class="flex items-center gap-4 mb-4">
                        <span
                            class="text-[9px] font-black tracking-widest opacity-20 group-hover:opacity-100 transition-opacity"
                        >
                            {formatTime(segment.startTime)}
                        </span>
                        {#if Math.abs($currentTime - segment.startTime) < 500}
                            <div
                                class="h-px bg-primary/20 flex-1 animate-in slide-in-from-left duration-700"
                            ></div>
                        {/if}
                    </div>

                    <p
                        class="text-xl font-medium leading-relaxed tracking-tight group-hover:translate-x-1 transition-transform duration-500"
                    >
                        {segment.text}
                    </p>

                    {#if segment.translations}
                        <div class="mt-8 space-y-6">
                            {#each Object.entries(segment.translations) as [lang, translation]}
                                <div
                                    class="animate-in fade-in slide-in-from-top-4 duration-700"
                                >
                                    <div
                                        class="text-[8px] font-black uppercase tracking-[0.3em] text-primary/40 mb-2"
                                    >
                                        {lang}
                                    </div>
                                    <p
                                        class="text-lg font-medium text-primary/80 leading-relaxed tracking-tight"
                                    >
                                        {translation}
                                    </p>
                                </div>
                            {/each}
                        </div>
                    {/if}
                </div>
            {/each}

            {#if transcriptionState.isTranscribing}
                <div class="pt-8 flex flex-col gap-4">
                    <div class="h-[1px] bg-base-content/5 w-full"></div>
                    <div class="flex items-center gap-3 animate-pulse">
                        <div class="w-2 h-2 rounded-full bg-primary/40"></div>
                        <span
                            class="text-[10px] font-black uppercase tracking-[0.2em] opacity-20"
                            >Analyzing context...</span
                        >
                    </div>
                </div>
            {/if}
        </div>
    </div>

    <!-- Minimal Fixed Audio Bar -->
    {#if $audioUrl}
        <div
            class="fixed bottom-12 left-1/2 -translate-x-1/2 w-full max-w-lg px-4 z-50"
        >
            <div
                class="bg-base-100/50 hover:bg-base-100 border border-base-content/10 rounded-2xl p-3 transition-all duration-500 flex items-center gap-4"
            >
                <audio
                    bind:this={audio}
                    src={$audioUrl}
                    on:timeupdate={handleTimeUpdate}
                    on:loadedmetadata={handleLoadedMetadata}
                    on:ended={() => (isPlaying = false)}
                    class="hidden"
                ></audio>

                <button
                    class="btn btn-primary btn-circle group overflow-hidden"
                    on:click={togglePlay}
                >
                    {#if isPlaying}
                        <Pause class="w-5 h-5 fill-current" />
                    {:else}
                        <Play class="w-5 h-5 fill-current ml-1" />
                    {/if}
                </button>

                <div class="flex-1 flex flex-col gap-0.5">
                    <input
                        type="range"
                        min="0"
                        max={duration}
                        value={$currentTime}
                        on:input={(e) => seek(Number(e.currentTarget.value))}
                        class="range range-primary range-xs h-1 opacity-50 hover:opacity-100 transition-opacity"
                    />
                    <div class="flex justify-between">
                        <span
                            class="text-[8px] font-black tracking-widest opacity-20"
                            >{formatTime($currentTime)}</span
                        >
                        <span
                            class="text-[8px] font-black tracking-widest opacity-20"
                            >{formatTime(duration)}</span
                        >
                    </div>
                </div>
            </div>
        </div>
    {/if}

    {#if transcriptionState.isTranscribing && transcriptionState.progress > 0}
        <div
            class="fixed top-0 left-0 h-0.5 bg-primary transition-all duration-500 z-[100]"
            style="width: {transcriptionState.progress}%"
        ></div>
    {/if}
</div>

<style>
    @reference "../../app.css";
</style>
