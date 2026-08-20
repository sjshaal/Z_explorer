<script lang="ts">
  import '../app.css';
  import { onMount } from 'svelte';
  import { base } from '$app/paths';
  import {
    namesData, fibData, seqData, letterFreq, dataReady,
    activeTab, activeView,
  } from '$lib/stores';
  import OverviewPanel   from '$lib/components/OverviewPanel.svelte';
  import SearchBar       from '$lib/components/SearchBar.svelte';
  import NameGraph       from '$lib/components/NameGraph.svelte';
  import NameTree        from '$lib/components/NameTree.svelte';
  import NameTable       from '$lib/components/NameTable.svelte';
  import NameDetailPanel from '$lib/components/NameDetailPanel.svelte';
  import FibTimeline     from '$lib/components/FibTimeline.svelte';
  import FibTable        from '$lib/components/FibTable.svelte';
  import ParashaHeatmap  from '$lib/components/ParashaHeatmap.svelte';
  import SequencesPanel  from '$lib/components/SequencesPanel.svelte';
  import GeometryPanel   from '$lib/components/GeometryPanel.svelte';
  import MusicPanel      from '$lib/components/MusicPanel.svelte';
  import ArtPanel        from '$lib/components/ArtPanel.svelte';
  import VoicePanel      from '$lib/components/VoicePanel.svelte';
  import FFTPanel        from '$lib/components/FFTPanel.svelte';

  let containerW = 900;
  let containerH = 500;

  async function loadJson(path: string) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
    return res.json();
  }

  onMount(async () => {
    try {
      const [nd, fd, sd, lf] = await Promise.all([
        loadJson(`${base}/data/zohar-names-72.json`),
        loadJson(`${base}/data/zohar-fibonacci-context.json`),
        loadJson(`${base}/data/zohar-sequences.json`),
        loadJson(`${base}/data/zohar-letter-freq.json`),
      ]);
      namesData.set(nd);
      fibData.set(fd);
      seqData.set(sd);
      letterFreq.set(lf);
      dataReady.set(true);
    } catch (e) {
      console.error('Data load failed:', e);
    }
  });

  const TABS = [
    { id: 'overview',  label: 'Overview',   icon: '◈' },
    { id: 'names',     label: '72 Names',   icon: 'ש' },
    { id: 'fibonacci', label: 'Fibonacci',  icon: 'φ' },
    { id: 'sequences', label: 'Sequences',  icon: '∞' },
    { id: 'parasha',   label: 'Parasha',    icon: '⊞' },
    { id: 'geometry',  label: '5D Geometry', icon: '✦' },
    { id: 'music',     label: 'Music',       icon: '♪' },
    { id: 'art',       label: 'Art',         icon: '✿' },
    { id: 'voice',     label: 'Voice',       icon: '◎' },
    { id: 'fft',       label: 'FFT',         icon: '~' },
  ];

  const VIEWS = [
    { id: 'graph',    label: 'Graph',    icon: '⬡' },
    { id: 'tree',     label: 'Tree',     icon: '⑃' },
    { id: 'timeline', label: 'Timeline', icon: '▦' },
    { id: 'table',    label: 'Table',    icon: '≡' },
  ];

  const TAB_VIEWS: Record<string, string[]> = {
    overview:  [],
    names:     ['graph', 'tree', 'table'],
    fibonacci: ['timeline', 'table'],
    sequences: [],
    parasha:   [],
    geometry:  [],
    music:     [],
    fft:       [],
  };

  const TAB_DEFAULT_VIEW: Record<string, string> = {
    names:     'graph',
    fibonacci: 'timeline',
    sequences: '',
    parasha:   '',
    geometry:  '',
    music:     '',
    art:       '',
    voice:     '',
    fft:       '',
  };

  function switchTab(id: string) {
    activeTab.set(id);
    const def = TAB_DEFAULT_VIEW[id];
    if (def) activeView.set(def);
  }
</script>

<div class="app">
  <!-- ── Header ──────────────────────────────────────────────── -->
  <header>
    <div class="logo">
      <span class="logo-glyph">⬡</span>
      <div class="logo-text">
        <span class="logo-title">Zohar Explorer</span>
        <span class="logo-sub">Vilna Edition · Pattern Analysis</span>
      </div>
    </div>

    <nav class="tabs">
      {#each TABS as t}
        <button
          class="tab-btn"
          class:active={$activeTab === t.id}
          on:click={() => switchTab(t.id)}
        >
          <span class="tab-icon">{t.icon}</span>
          {t.label}
        </button>
      {/each}
    </nav>

    <div class="views">
      {#each VIEWS as v}
        {#if (TAB_VIEWS[$activeTab] ?? []).includes(v.id)}
          <button
            class="btn-ghost view-btn"
            class:active={$activeView === v.id}
            on:click={() => activeView.set(v.id)}
            title={v.label}
          >
            {v.icon}
          </button>
        {/if}
      {/each}
    </div>
  </header>

  <!-- ── Main ───────────────────────────────────────────────── -->
  <main>
    {#if !$dataReady}
      <div class="loading">
        <div class="spinner"></div>
        <p>Loading Zohar analysis data…</p>
      </div>

    {:else if $activeTab === 'overview'}
      <OverviewPanel />

    {:else if $activeTab === 'names'}
      <SearchBar />
      <div class="names-layout">
        <div class="viz-pane" bind:clientWidth={containerW} bind:clientHeight={containerH}>
          {#if $activeView === 'tree'}
            <NameTree width={containerW} height={containerH} />
          {:else if $activeView === 'table'}
            <NameTable />
          {:else}
            <NameGraph width={containerW} height={containerH} />
          {/if}
        </div>
        <aside class="detail-pane card">
          <NameDetailPanel />
        </aside>
      </div>

    {:else if $activeTab === 'fibonacci'}
      <div class="full-viz" bind:clientWidth={containerW} bind:clientHeight={containerH}>
        {#if $activeView === 'table'}
          <FibTable />
        {:else}
          <FibTimeline width={containerW} height={containerH} />
        {/if}
      </div>

    {:else if $activeTab === 'sequences'}
      <SequencesPanel />

    {:else if $activeTab === 'parasha'}
      <div class="full-viz" bind:clientWidth={containerW} bind:clientHeight={containerH}>
        <ParashaHeatmap width={containerW} height={containerH} />
      </div>

    {:else if $activeTab === 'geometry'}
      <GeometryPanel />

    {:else if $activeTab === 'music'}
      <MusicPanel />

    {:else if $activeTab === 'art'}
      <ArtPanel />

    {:else if $activeTab === 'voice'}
      <VoicePanel />

    {:else if $activeTab === 'fft'}
      <FFTPanel />

    {/if}
  </main>
  <slot />
</div>

<style>
  .app { display: flex; flex-direction: column; height: 100dvh; overflow: hidden; }

  header {
    height: var(--header-h);
    display: flex; align-items: center; gap: 0;
    background: var(--bg2);
    border-bottom: 1px solid var(--border);
    padding: 0 14px;
    flex-shrink: 0;
    z-index: 10;
  }

  .logo { display: flex; align-items: center; gap: 10px; margin-right: 20px; }
  .logo-glyph { font-size: 22px; color: var(--gold); }
  .logo-title { display: block; font-weight: 700; font-size: 14px; color: var(--text); }
  .logo-sub   { display: block; font-size: 10px; color: var(--text3); }

  .tabs { display: flex; align-items: center; flex: 1; gap: 2px; }
  .tab-btn {
    display: flex; align-items: center; gap: 6px;
    padding: 0 14px; height: var(--header-h);
    background: transparent; border: none;
    color: var(--text2); font-size: 13px; font-weight: 500;
    cursor: pointer;
    border-bottom: 2px solid transparent;
    transition: color 0.15s, border-color 0.15s;
  }
  .tab-btn:hover { color: var(--text); }
  .tab-btn.active { color: var(--gold); border-bottom-color: var(--gold); }
  .tab-icon { font-size: 15px; }

  .views { display: flex; gap: 4px; margin-left: 12px; }
  .view-btn { padding: 5px 10px; font-size: 16px; }

  main { flex: 1; overflow: hidden; display: flex; flex-direction: column; }

  .loading {
    display: flex; flex-direction: column;
    align-items: center; justify-content: center;
    height: 100%; gap: 16px; color: var(--text3);
  }
  .spinner {
    width: 32px; height: 32px;
    border: 2px solid var(--border);
    border-top-color: var(--gold);
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
  }
  @keyframes spin { to { transform: rotate(360deg); } }

  .names-layout {
    flex: 1; display: grid;
    grid-template-columns: 1fr 280px;
    overflow: hidden;
  }
  .viz-pane { overflow: hidden; position: relative; }
  .detail-pane { border-left: 1px solid var(--border); border-radius: 0; overflow: hidden; }

  .full-viz { flex: 1; overflow: hidden; padding: 14px; }
</style>
