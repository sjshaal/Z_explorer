<script lang="ts">
  import { selectedName, hoveredName, namesData, GROUP_META } from '$lib/stores';

  $: nm = $selectedName ?? $hoveredName;
  $: grpIdx = nm ? Math.floor((nm.n - 1) / 9) : 0;
  $: grpMeta = GROUP_META[grpIdx];

  // Top parashas for this name
  $: topParashas = nm
    ? Object.entries(nm.byParasha)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
    : [];

  // Max hits for bar scaling
  $: maxHits = topParashas[0]?.[1] ?? 1;

  // Sibling names in same group
  $: siblings = $namesData
    ? $namesData.nameStats
        .filter(n => n !== nm && Math.floor((n.n - 1) / 9) === grpIdx)
        .sort((a, b) => b.total - a.total)
        .slice(0, 4)
    : [];
</script>

<div class="panel" class:empty={!nm}>
  {#if !nm}
    <div class="empty-hint">
      <span class="gold">◆</span>
      <p>Click or hover a Name to see details</p>
    </div>
  {:else}
    <div class="name-header" style="--gc: {grpMeta?.cssVar ?? '#fff'}">
      <div class="name-number">#{nm.n}</div>
      <div class="heb name-heb">{nm.heb}</div>
      <div class="name-title">{nm.name}</div>
      <div class="name-gem">
        <span class="label">Gematria</span>
        <span class="value">{nm.gem}</span>
      </div>
    </div>

    {#if nm.sacredNote}
      <div class="sacred-note">
        <span class="star">★</span>
        {nm.sacredNote}
      </div>
    {/if}

    <div class="meaning">{nm.meaning}</div>

    <div class="meta-row">
      <div class="tag bg-grp-{grpIdx} grp-{grpIdx}">{grpMeta?.label} · {grpMeta?.en}</div>
      <div class="tag" style="color:var(--text2);border-color:var(--border)">{nm.attr}</div>
    </div>

    <div class="stat-row">
      <div class="stat">
        <span class="stat-val">{nm.total.toLocaleString()}</span>
        <span class="stat-lbl">corpus hits</span>
      </div>
      <div class="stat">
        <span class="stat-val">{topParashas.length}</span>
        <span class="stat-lbl">parashas</span>
      </div>
    </div>

    <hr class="sep" />

    <div class="section-label">Top Parashas</div>
    <div class="parasha-bars">
      {#each topParashas as [p, count]}
        <div class="p-row">
          <div class="p-name heb">{p}</div>
          <div class="p-bar-wrap">
            <div class="p-bar" style="width:{(count/maxHits)*100}%;background:var(--gc)"></div>
          </div>
          <div class="p-count">{count}</div>
        </div>
      {/each}
    </div>

    {#if siblings.length}
      <hr class="sep" />
      <div class="section-label">Same Group ({grpMeta?.label})</div>
      <div class="siblings">
        {#each siblings as s}
          <button class="sibling" on:click={() => selectedName.set(s)}>
            <span class="heb sib-heb grp-{grpIdx}">{s.heb}</span>
            <span class="sib-name">#{s.n} {s.name}</span>
            <span class="sib-hits">{s.total.toLocaleString()}</span>
          </button>
        {/each}
      </div>
    {/if}
  {/if}
</div>

<style>
  .panel {
    display: flex;
    flex-direction: column;
    gap: 10px;
    height: 100%;
    overflow-y: auto;
    padding: 14px;
  }
  .empty { align-items: center; justify-content: center; }
  .empty-hint { text-align: center; color: var(--text3); }
  .empty-hint .gold { font-size: 22px; color: var(--gold); display: block; margin-bottom: 8px; }
  .empty-hint p { font-size: 13px; }

  .name-header {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 12px;
    background: rgba(255,255,255,0.04);
    border-radius: var(--radius-sm);
    border-left: 3px solid var(--gc);
  }
  .name-number { color: var(--text3); font-size: 11px; font-weight: 600; min-width: 28px; }
  .name-heb { font-size: 22px; color: var(--gc); }
  .name-title { flex: 1; font-weight: 600; font-size: 15px; }
  .name-gem { text-align: right; }
  .name-gem .label { display: block; font-size: 10px; color: var(--text3); }
  .name-gem .value { font-size: 18px; font-weight: 700; color: var(--gold); }

  .sacred-note {
    background: rgba(232,166,52,0.08);
    border: 1px solid rgba(232,166,52,0.25);
    border-radius: var(--radius-sm);
    padding: 8px 12px;
    font-size: 12px;
    color: var(--gold);
  }
  .star { margin-right: 5px; }

  .meaning { font-size: 13px; color: var(--text2); line-height: 1.5; }

  .meta-row { display: flex; gap: 6px; flex-wrap: wrap; }

  .stat-row { display: flex; gap: 16px; }
  .stat { text-align: center; }
  .stat-val { display: block; font-size: 22px; font-weight: 700; color: var(--text); }
  .stat-lbl { font-size: 10px; color: var(--text3); }

  .section-label { font-size: 11px; font-weight: 600; color: var(--text3); text-transform: uppercase; letter-spacing: 0.06em; }

  .parasha-bars { display: flex; flex-direction: column; gap: 5px; }
  .p-row { display: flex; align-items: center; gap: 8px; }
  .p-name { font-size: 11px; color: var(--text2); min-width: 90px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .p-bar-wrap { flex: 1; height: 8px; background: var(--surface2); border-radius: 99px; overflow: hidden; }
  .p-bar { height: 100%; border-radius: 99px; opacity: 0.7; transition: width 0.4s; }
  .p-count { font-size: 11px; color: var(--text3); min-width: 36px; text-align: right; }

  .siblings { display: flex; flex-direction: column; gap: 4px; }
  .sibling {
    display: flex; align-items: center; gap: 8px;
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 6px 10px;
    cursor: pointer;
    transition: border-color 0.15s;
    text-align: left;
  }
  .sibling:hover { border-color: var(--border-h); }
  .sib-heb { font-size: 15px; min-width: 36px; }
  .sib-name { flex: 1; font-size: 12px; color: var(--text2); }
  .sib-hits { font-size: 11px; color: var(--text3); }
</style>
