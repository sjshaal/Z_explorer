<script lang="ts">
  import { seqData } from '$lib/stores';

  $: seq = $seqData;

  // Flatten sacredEquations object into displayable rows
  $: equations = seq ? [
    seq.sacredEquations.oneAndLove && {
      label: 'One & Love',
      lines: [`אחד (Echad) = ${seq.sacredEquations.oneAndLove.echad}`, `אהבה (Ahavah) = ${seq.sacredEquations.oneAndLove.ahavah}`, `Sum = ${seq.sacredEquations.oneAndLove.sum} = יהוה`],
    },
    seq.sacredEquations.triangleOfLove && {
      label: 'Triangle of Love',
      lines: [`T(13) = ${seq.sacredEquations.triangleOfLove.tn}`, `יהוה + אדני = ${seq.sacredEquations.triangleOfLove.yhvhPlusAdonai}`],
    },
    seq.sacredEquations.genesisVerse && {
      label: 'Genesis Verse',
      lines: [`Sum = ${seq.sacredEquations.genesisVerse.total}`, `T(73) = ${seq.sacredEquations.genesisVerse.t73}`, `Factors: ${seq.sacredEquations.genesisVerse.factors.join(' × ')}`],
    },
    seq.sacredEquations.sefirotYetzirah && {
      label: '231 Gates (Sefer Yetzirah)',
      lines: [`T(21) = ${seq.sacredEquations.sefirotYetzirah.t21}`, `Letter pairs = ${seq.sacredEquations.sefirotYetzirah.gates}`],
    },
    seq.sacredEquations.malkhutPerfect && {
      label: 'Malkhut Perfect Number',
      lines: [`מלכות = ${seq.sacredEquations.malkhutPerfect.malkhut}`, `Perfect number: ${seq.sacredEquations.malkhutPerfect.perfectNumber ? '✓' : '✗'}`],
    },
    seq.sacredEquations.gevurahCube && {
      label: 'Gevurah as Cube',
      lines: [`גבורה = ${seq.sacredEquations.gevurahCube.gevurah}`, `6³ = ${seq.sacredEquations.gevurahCube.sixCubed}`],
    },
  ].filter(Boolean) : [];
</script>

<div class="seq-page">
  {#if seq}

    <!-- Sacred equations -->
    <div class="card section">
      <div class="section-label">Sacred Equations — Verified in Corpus</div>
      <div class="eq-grid">
        {#each equations as eq}
          <div class="eq-card">
            <div class="eq-title">{eq.label}</div>
            {#each eq.lines as line}
              <div class="eq-line">{line}</div>
            {/each}
          </div>
        {/each}
      </div>
    </div>

    <div class="two-col">
      <!-- Sefirot values -->
      <div class="card section">
        <div class="section-label">Sefirot Gematria Values</div>
        <div class="sef-list">
          {#each seq.sefirot as s}
            <div class="sef-row" class:sacred={s.perfect || s.prime}>
              <span class="heb sef-heb">{s.hebrew}</span>
              <span class="sef-name">{s.name}</span>
              <span class="sef-val">{s.val}</span>
              <span class="sef-flags">
                {#if s.perfect}<span class="flag gold">perfect</span>{/if}
                {#if s.prime}<span class="flag cyan">prime</span>{/if}
                {#if s.triangular}<span class="flag purple">T({s.triangular})</span>{/if}
              </span>
            </div>
          {/each}
        </div>
      </div>

      <!-- Golden pairs -->
      <div class="card section">
        <div class="section-label">Top φ (Golden Ratio) Word Pairs</div>
        <table class="small-table">
          <thead>
            <tr>
              <th>Word A</th>
              <th>Val A</th>
              <th>Word B</th>
              <th>Val B</th>
              <th>Ratio</th>
            </tr>
          </thead>
          <tbody>
            {#each (seq.topGoldenPairs ?? []).slice(0, 15) as p}
              <tr>
                <td class="heb">{p.wordA}</td>
                <td class="gold">{p.a}</td>
                <td class="heb">{p.wordB}</td>
                <td class="gold">{p.b}</td>
                <td class="phi">{p.ratio.toFixed(5)}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    </div>

    <!-- Top Fibonacci runs -->
    {#if seq.topFibRuns?.length}
      <div class="card section">
        <div class="section-label">Top Fibonacci Runs in Corpus</div>
        <table class="small-table">
          <thead>
            <tr>
              <th>Folio</th>
              <th>Parasha</th>
              <th>Sequence</th>
              <th>Max Error</th>
            </tr>
          </thead>
          <tbody>
            {#each seq.topFibRuns.slice(0, 12) as r}
              <tr>
                <td class="mono">{r.ref}</td>
                <td class="heb">{r.section}</td>
                <td class="gold">{r.values.join(' · ')}</td>
                <td class="dim">{(r.maxError * 100).toFixed(2)}%</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

    <!-- Prime passages -->
    {#if seq.primePassages?.length}
      <div class="card section">
        <div class="section-label">Passages with Highest Word Count (Prime Analysis)</div>
        <table class="small-table">
          <thead>
            <tr>
              <th>Folio</th>
              <th>Parasha</th>
              <th>Total words</th>
            </tr>
          </thead>
          <tbody>
            {#each seq.primePassages.slice(0, 12) as p}
              <tr>
                <td class="mono">{p.ref}</td>
                <td class="heb">{p.section}</td>
                <td class="gold">{p.total.toLocaleString()}</td>
              </tr>
            {/each}
          </tbody>
        </table>
      </div>
    {/if}

  {/if}
</div>

<style>
  .seq-page { display:flex; flex-direction:column; gap:14px; padding:14px; overflow-y:auto; height:100%; }
  .section { padding:14px; }
  .section-label { font-size:11px; font-weight:600; color:var(--text3); text-transform:uppercase; letter-spacing:0.06em; margin-bottom:10px; }

  .eq-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(220px,1fr)); gap:10px; }
  .eq-card {
    background:var(--bg3); border:1px solid var(--border);
    border-radius:var(--radius-sm); padding:12px;
  }
  .eq-title { font-size:12px; font-weight:600; color:var(--gold); margin-bottom:6px; }
  .eq-line { font-size:12px; color:var(--text2); line-height:1.7; }

  .two-col { display:grid; grid-template-columns:1fr 1fr; gap:14px; }

  .sef-list { display:flex; flex-direction:column; gap:5px; }
  .sef-row { display:flex; align-items:center; gap:8px; padding:5px 0; border-bottom:1px solid rgba(232,166,52,0.06); }
  .sef-row.sacred { background:rgba(232,166,52,0.04); border-radius:4px; padding:5px 6px; }
  .sef-heb { font-size:16px; min-width:60px; }
  .sef-name { flex:1; font-size:12px; color:var(--text2); }
  .sef-val { font-size:15px; font-weight:600; color:var(--gold); min-width:44px; text-align:right; }
  .sef-flags { display:flex; gap:4px; }
  .flag { font-size:9px; padding:1px 5px; border-radius:99px; border:1px solid; }
  .flag.gold { color:var(--gold); border-color:var(--gold); }
  .flag.cyan { color:var(--cyan); border-color:var(--cyan); }
  .flag.purple { color:var(--purple); border-color:var(--purple); }

  .small-table { width:100%; border-collapse:collapse; font-size:12px; }
  .small-table th { padding:7px 10px; text-align:left; color:var(--text3); font-size:10px; font-weight:600; text-transform:uppercase; border-bottom:1px solid var(--border); }
  .small-table td { padding:6px 10px; vertical-align:middle; border-bottom:1px solid rgba(232,166,52,0.05); }
  .small-table tr:hover td { background:rgba(232,166,52,0.04); }
  .gold { color:var(--gold); font-weight:600; }
  .cyan { color:var(--cyan); }
  .phi  { color:var(--purple); font-family:var(--font-mono); font-size:11px; }
  .dim  { color:var(--text3); font-size:11px; }
  .mono { font-family:var(--font-mono); font-size:11px; }
</style>
