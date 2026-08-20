<script lang="ts">
  import { filteredNames, selectedName, GROUP_META } from '$lib/stores';

  let sortKey = 'total';
  let sortDir = -1;

  function setSort(key: string) {
    if (sortKey === key) sortDir = sortDir === 1 ? -1 : 1;
    else { sortKey = key; sortDir = -1; }
  }

  $: sorted = [...$filteredNames].sort((a, b) => {
    const av = (a as any)[sortKey], bv = (b as any)[sortKey];
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * sortDir;
    return String(av).localeCompare(String(bv)) * sortDir;
  });

  function arrow(key: string) {
    if (sortKey !== key) return '';
    return sortDir === 1 ? ' ↑' : ' ↓';
  }
</script>

<div class="table-wrap">
  <table>
    <thead>
      <tr>
        <th on:click={() => setSort('n')}>#{ arrow('n')}</th>
        <th>Hebrew</th>
        <th on:click={() => setSort('name')}>Name{ arrow('name')}</th>
        <th on:click={() => setSort('gem')}>Gem{ arrow('gem')}</th>
        <th>Group</th>
        <th on:click={() => setSort('attr')}>Attr{ arrow('attr')}</th>
        <th on:click={() => setSort('total')}>Hits{ arrow('total')}</th>
        <th>Meaning</th>
      </tr>
    </thead>
    <tbody>
      {#each sorted as nm}
        {@const grp = Math.floor((nm.n - 1) / 9)}
        <tr
          class:selected={$selectedName?.n === nm.n}
          on:click={() => selectedName.set(nm)}
        >
          <td class="muted">{nm.n}</td>
          <td><span class="heb grp-{grp}" style="font-size:16px">{nm.heb}</span></td>
          <td class="bold">{nm.name}</td>
          <td><span class="gem-val">{nm.gem}</span></td>
          <td>
            <span class="tag bg-grp-{grp} grp-{grp}" style="font-size:10px">
              {GROUP_META[grp]?.label}
            </span>
          </td>
          <td class="muted">{nm.attr}</td>
          <td class="gold">{nm.total.toLocaleString()}</td>
          <td class="muted meaning-cell">{nm.meaning}</td>
        </tr>
      {/each}
    </tbody>
  </table>
  {#if sorted.length === 0}
    <div class="empty">No Names match current filters.</div>
  {/if}
</div>

<style>
  .table-wrap { overflow: auto; height: 100%; }

  table { width: 100%; border-collapse: collapse; font-size: 12.5px; }

  thead { position: sticky; top: 0; z-index: 2; background: var(--bg2); }
  th {
    padding: 9px 12px; text-align: left;
    color: var(--text3); font-weight: 600; font-size: 11px;
    text-transform: uppercase; letter-spacing: 0.05em;
    border-bottom: 1px solid var(--border);
    cursor: pointer; user-select: none; white-space: nowrap;
  }
  th:hover { color: var(--gold); }

  tbody tr {
    border-bottom: 1px solid rgba(232,166,52,0.06);
    cursor: pointer;
    transition: background 0.1s;
  }
  tbody tr:hover  { background: rgba(232,166,52,0.04); }
  tbody tr.selected { background: rgba(232,166,52,0.09); }

  td { padding: 8px 12px; vertical-align: middle; }
  .muted  { color: var(--text2); }
  .bold   { font-weight: 500; color: var(--text); }
  .gold   { color: var(--gold); font-weight: 600; }
  .gem-val { color: var(--purple); font-weight: 600; }
  .meaning-cell { max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

  .empty { text-align: center; padding: 40px; color: var(--text3); font-size: 13px; }
</style>
