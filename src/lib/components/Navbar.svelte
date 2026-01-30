<script lang="ts">
    import { activeTab } from "../stores/ui";
    import { Zap, History, Settings } from "lucide-svelte";
</script>

<div class="flex items-center justify-center w-full mb-12">
    <div
        class="bg-base-200/50 p-1 rounded-2xl border border-base-content/5 flex gap-1"
    >
        <button
            class="tab rounded-xl gap-2 transition-all duration-300 {$activeTab ===
            'transcribe'
                ? 'bg-base-100 shadow-sm text-primary'
                : 'opacity-40 hover:opacity-100'}"
            on:click={() => ($activeTab = "transcribe")}
        >
            <Zap class="w-4 h-4" />
            <span
                class="text-[10px] font-black uppercase tracking-widest hidden md:inline"
                >Transcribe</span
            >
        </button>
        <button
            class="tab rounded-xl gap-2 transition-all duration-300 {$activeTab ===
            'history'
                ? 'bg-base-100 shadow-sm text-primary'
                : 'opacity-40 hover:opacity-100'}"
            on:click={() => ($activeTab = "history")}
        >
            <History class="w-4 h-4" />
            <span
                class="text-[10px] font-black uppercase tracking-widest hidden md:inline"
                >History</span
            >
        </button>
    </div>
</div>

<style>
    @reference "../../app.css";
    .tabs-box {
        display: flex;
        gap: 0.25rem;
    }
    .tab {
        @apply px-4 py-2 flex items-center;
        height: auto;
    }
</style>
