<script lang="ts">
  import { search, attrList, parashaList, GROUP_META } from '$lib/stores';

  function clear() {
    search.set({ query:'', gemValue:'', attr:'', parasha:'', group:-1, minHits:0 });
  }

  $: hasFilter = $search.query || $search.gemValue || $search.attr || $search.parasha || $search.group !== -1 || $search.minHits > 0;
</script>

<div class="search-bar">
  <!-- Free text -->
  <div class="field grow">
    <span class="icon">⌕</span>
    <input
      type="text"
      placeholder="Search name, meaning, attribute, Hebrew…"
      bind:value={$search.query}
    />
  </div>

  <!-- Gematria value -->
  <div class="field narrow">
    <span class="icon">◆</span>
    <input
      type="number"
      placeholder="Gematria"
      min="1" max="9999"
      bind:value={$search.gemValue}
      style="width:80px"
    />
  </div>

  <!-- Attribute -->
  <select bind:value={$search.attr} style="width:120px">
    <option value="">All attributes</option>
    {#each $attrList as a}
      <option value={a}>{a}</option>
    {/each}
  </select>

  <!-- Sefirot group -->
  <select bind:value={$search.group} style="width:130px">
    <option value={-1}>All Sefirot</option>
    {#each GROUP_META as gm, i}
      <option value={i}>{gm.label} · {gm.en}</option>
    {/each}
  </select>

  <!-- Parasha -->
  <select bind:value={$search.parasha} style="width:130px">
    <option value="">All parashas</option>
    {#each $parashaList as p}
      <option value={p}>{p}</option>
    {/each}
  </select>

  <!-- Min hits -->
  <div class="field narrow">
    <input
      type="number"
      placeholder="Min hits"
      min="0"
      bind:value={$search.minHits}
      style="width:80px"
    />
  </div>

  {#if hasFilter}
    <button class="btn-ghost" on:click={clear} style="white-space:nowrap">× Clear</button>
  {/if}
</div>

<style>
  .search-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 14px;
    background: var(--bg2);
    border-bottom: 1px solid var(--border);
    flex-wrap: wrap;
  }
  .field {
    display: flex;
    align-items: center;
    gap: 6px;
    background: var(--bg3);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 0 10px;
    transition: border-color 0.15s;
  }
  .field:focus-within { border-color: var(--gold-dim); }
  .field input { border: none; background: transparent; padding: 7px 0; }
  .field.grow { flex: 1; min-width: 180px; }
  .field.narrow { flex-shrink: 0; }
  .icon { color: var(--text3); font-size: 14px; }
</style>
