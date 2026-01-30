<script lang="ts">
    import { onMount } from "svelte";
    import { Trash2, ChevronRight } from "lucide-svelte";
    import {
        storageService,
        type HistoryEntry,
    } from "../services/storage.service";
    import { selectedHistoryId, activeTab } from "../stores/ui";

    let entries = $state<HistoryEntry[]>([]);
    let loading = $state(true);

    onMount(async () => {
        await fetchHistory();
    });

    const fetchHistory = async () => {
        loading = true;
        entries = await storageService.getAllEntries();
        loading = false;
    };

    const deleteEntry = async (id: string, e: Event) => {
        e.stopPropagation();
        if (confirm("Are you sure you want to delete this transcription?")) {
            await storageService.deleteEntry(id);
            await fetchHistory();
        }
    };

    const formatDate = (iso: string) => {
        return new Date(iso).toLocaleDateString(undefined, {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
        });
    };
</script>

<div class="max-w-2xl mx-auto w-full py-12">
    <div class="mb-20">
        <h1 class="text-4xl font-outfit font-black tracking-tight mb-2">
            History.
        </h1>
        <p class="text-[10px] font-black uppercase tracking-[0.2em] opacity-20">
            Local Archive
        </p>
    </div>

    {#if loading}
        <div class="flex flex-col items-center justify-center py-20 opacity-20">
            <div class="loading loading-spinner loading-sm"></div>
        </div>
    {:else if entries.length === 0}
        <div
            class="flex flex-col items-center justify-center py-32 text-center opacity-20"
        >
            <p class="text-[10px] font-black uppercase tracking-[0.3em]">
                Archive is empty
            </p>
        </div>
    {:else}
        <div class="space-y-px">
            {#each entries as entry}
                <div
                    role="button"
                    tabindex="0"
                    class="group flex items-center gap-6 py-6 border-b border-base-content/5 transition-all cursor-pointer hover:bg-base-200/30 -mx-6 px-6"
                    on:click={() => {
                        $selectedHistoryId = entry.id;
                        $activeTab = "transcribe";
                    }}
                    on:keydown={(e) => {
                        if (e.key === "Enter") {
                            $selectedHistoryId = entry.id;
                            $activeTab = "transcribe";
                        }
                    }}
                >
                    <div class="flex-1 min-w-0">
                        <h4
                            class="text-base font-bold truncate mb-1 opacity-80 group-hover:opacity-100 group-hover:text-primary transition-all"
                        >
                            {entry.file_name}
                        </h4>
                        <div
                            class="flex items-center gap-3 text-[9px] font-black uppercase tracking-widest opacity-20"
                        >
                            <span>{formatDate(entry.timestamp)}</span>
                            <span
                                class="w-1 h-1 rounded-full bg-base-content/20"
                            ></span>
                            <span>{entry.model.split("/").pop()}</span>
                        </div>
                    </div>

                    <div
                        class="flex items-center gap-4 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                        <button
                            class="btn btn-ghost btn-circle btn-xs hover:text-error transition-colors"
                            on:click={(e) => deleteEntry(entry.id, e)}
                        >
                            <Trash2 class="w-3.5 h-3.5" />
                        </button>
                        <ChevronRight class="w-4 h-4 opacity-20" />
                    </div>
                </div>
            {/each}
        </div>
    {/if}
</div>
