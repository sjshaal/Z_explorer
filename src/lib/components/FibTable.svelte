<script lang="ts">
  import { fibData } from '$lib/stores';

  $: runs = $fibData?.topRuns ?? [];
  $: terms = ($fibData?.enrichedTerms ?? []).sort((a, b) => b.enrichment - a.enrichment);
</script>

<div class="fib-table-page">
  <!-- Enrichment terms -->
  <div class="section card">
    <div class="section-label">Term Enrichment Near Fibonacci Runs</div>
    <div class="enrichment-grid">
      {#each terms as t}
        <div class="enr-row" class:strong={t.enrichment > 1.5}>
          <div class="enr-term heb">{t.term}</div>
          <div class="enr-label">{t.label}</div>
          <div class="enr-bar-wrap">
            <div
              class="enr-bar"
              style="width:{Math.min((t.enrichment/3)*100,100)}%;
                     background:{t.enrichment>1.5 ? 'var(--gold)' : t.enrichment>1.2 ? 'var(--cyan)' : 'var(--text3)'}"
            ></div>
          </div>
          <div class="enr-val" class:gold={t.enrichment > 1.5}>{t.enrichment.toFixed(2)}×</div>
        </div>
      {/each}
    </div>
  </div>

  <!-- Top Fibonacci runs -->
  <div class="section card">
    <div class="section-label">Top Fibonacci Runs in Corpus</div>
    <table>
      <thead>
        <tr>
          <th>Folio</th>
          <th>Parasha</th>
          <th>Length</th>
          <th>Values</th>
          <th>Max Error</th>
          <th>Nearby terms</th>
        </tr>
      </thead>
      <tbody>
        {#each runs as run}
          <tr>
            <td class="mono">{run.ref}</td>
            <td class="heb">{run.section}</td>
            <td class="gold">{run.length}</td>
            <td class="mono dim">{run.values.slice(0,6).join('→')}{run.values.length > 6 ? '…' : ''}</td>
            <td class="dim">{((run.maxError ?? 0) * 100).toFixed(1)}%</td>
            <td class="terms-cell">
              {#each (run.termHits ?? []).slice(0, 4) as t}
                <span class="tag" style="color:var(--gold);border-color:rgba(232,166,52,0.3);font-size:10px">{t}</span>
              {/each}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
</div>

<style>
  .fib-table-page { display:flex; flex-direction:column; gap:14px; padding:14px; overflow-y:auto; height:100%; }

  .section { padding:14px; }
  .section-label { font-size:11px; font-weight:600; color:var(--text3); text-transform:uppercase; letter-spacing:0.06em; margin-bottom:10px; }

  .enrichment-grid { display:flex; flex-direction:column; gap:6px; }
  .enr-row { display:flex; align-items:center; gap:10px; }
  .enr-term { font-size:15px; min-width:42px; color:var(--text); }
  .enr-label { font-size:12px; color:var(--text2); min-width:140px; }
  .enr-bar-wrap { flex:1; height:8px; background:var(--surface2); border-radius:99px; overflow:hidden; }
  .enr-bar { height:100%; border-radius:99px; transition:width 0.4s; opacity:0.7; }
  .enr-val { font-size:12px; font-weight:600; color:var(--text2); min-width:40px; text-align:right; }
  .enr-val.gold { color:var(--gold); }
  .enr-row.strong .enr-label { color:var(--text); }

  table { width:100%; border-collapse:collapse; font-size:12.5px; }
  thead th {
    padding:8px 12px; text-align:left;
    color:var(--text3); font-size:11px; font-weight:600;
    text-transform:uppercase; letter-spacing:0.05em;
    border-bottom:1px solid var(--border);
  }
  tbody tr { border-bottom:1px solid rgba(232,166,52,0.06); }
  tbody tr:hover { background:rgba(232,166,52,0.04); }
  td { padding:7px 12px; vertical-align:middle; }
  .mono { font-family:var(--font-mono); font-size:11px; }
  .gold { color:var(--gold); font-weight:600; }
  .dim  { color:var(--text3); }
  .terms-cell { display:flex; gap:4px; flex-wrap:wrap; }
</style>
