<script lang="ts">
  import { onMount } from "svelte";
  import { activeTab, selectedHistoryId } from "./lib/stores/ui";
  import { transcriptionService } from "./lib/services/transcription.service";
  import Navbar from "./lib/components/Navbar.svelte";
  import TranscriptionView from "./lib/components/TranscriptionView.svelte";
  import SessionDetail from "./lib/components/SessionDetail.svelte";
  import HistoryView from "./lib/components/HistoryView.svelte";

  let isTranscribing = $state(false);
  let hasSegments = $state(false);

  $effect(() => {
    const unsubscribe = transcriptionService.state.subscribe((s) => {
      isTranscribing = s.isTranscribing;
      hasSegments = s.segments.length > 0;
    });
    return unsubscribe;
  });

  const resetSession = () => {
    $selectedHistoryId = null;
    transcriptionService.reset();
  };
</script>

<div class="min-h-screen bg-base-100 flex flex-col items-center py-12 px-6">
  <Navbar />

  <main class="w-full max-w-4xl flex-1 flex flex-col">
    {#if $activeTab === "transcribe"}
      {#if isTranscribing || hasSegments || $selectedHistoryId}
        <SessionDetail historyId={$selectedHistoryId} />
      {:else}
        <TranscriptionView />
      {/if}
    {:else if $activeTab === "history"}
      <HistoryView />
    {/if}
  </main>

  <footer class="mt-20 opacity-20 hover:opacity-100 transition-opacity">
    <a
      href="https://github.com/yetanothercheer"
      target="_blank"
      class="text-[10px] font-black tracking-[0.4em] uppercase hover:text-primary transition-colors"
    >
      github.com/yetanothercheer
    </a>
  </footer>
</div>

<style>
  @reference "./app.css";
  :global(html, body) {
    @apply bg-base-100 min-h-screen;
  }
</style>
