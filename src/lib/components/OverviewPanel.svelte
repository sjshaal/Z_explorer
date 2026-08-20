<script lang="ts">
  import { onMount } from 'svelte';
  import * as d3 from 'd3';
  import { namesData, fibData, seqData, GROUP_META, activeTab } from '$lib/stores';

  const NAV_CARDS = [
    { tab: 'names',     icon: 'ש', label: '72 Names Explorer',  desc: 'Search by meaning, gematria, or Sefirot group',             color: 'var(--gold)' },
    { tab: 'fibonacci', icon: 'φ', label: 'Fibonacci & φ',       desc: 'Runs by parasha, enriched teachings, golden pairs',          color: 'var(--cyan)' },
    { tab: 'sequences', icon: '∞', label: 'Sacred Sequences',    desc: 'Equations, Sefirot values, prime passages',                  color: 'var(--purple)' },
    { tab: 'parasha',   icon: '⊞', label: 'Parasha Heatmap',     desc: 'Sefirot-group density across every weekly portion',          color: 'var(--green)' },
  ];

  // Sefirot donut chart
  let donutEl: SVGSVGElement;

  $: if (donutEl && $namesData) drawDonut();

  function drawDonut() {
    if (!donutEl || !$namesData) return;
    d3.select(donutEl).selectAll('*').remove();

    const w = 220, h = 220, r = 88, ir = 52;
    const S = d3.select(donutEl).attr('viewBox', `0 0 ${w} ${h}`);
    const g = S.append('g').attr('transform', `translate(${w/2},${h/2})`);

    const pie = d3.pie<typeof $namesData.groupTotals[0]>()
      .value(d => d.total).sort(null);

    const arc = d3.arc<d3.PieArcDatum<typeof $namesData.groupTotals[0]>>()
      .innerRadius(ir).outerRadius(r).cornerRadius(3).padAngle(0.025);

    const arcHover = d3.arc<d3.PieArcDatum<typeof $namesData.groupTotals[0]>>()
      .innerRadius(ir).outerRadius(r + 7).cornerRadius(3).padAngle(0.025);

    const slices = pie($namesData.groupTotals);

    g.selectAll('path').data(slices).join('path')
      .attr('d', arc)
      .attr('fill', (_, i) => GROUP_META[i]?.cssVar ?? '#fff')
      .attr('fill-opacity', 0.65)
      .attr('stroke', 'var(--bg)')
      .attr('stroke-width', 1.5)
      .attr('cursor', 'pointer')
      .on('mouseenter', function(_, d) {
        d3.select(this).transition().duration(120).attr('d', arcHover(d) ?? '');
      })
      .on('mouseleave', function(_, d) {
        d3.select(this).transition().duration(120).attr('d', arc(d) ?? '');
      })
      .append('title').text((_, i) =>
        `${GROUP_META[i]?.label} — ${$namesData!.groupTotals[i]?.pct.toFixed(1)}%`);

    // Center label
    g.append('text').attr('text-anchor', 'middle').attr('y', -6)
      .attr('fill', 'var(--gold)').attr('font-size', 13).attr('font-weight', 700)
      .text($namesData.meta.totalHits.toLocaleString());
    g.append('text').attr('text-anchor', 'middle').attr('y', 10)
      .attr('fill', 'var(--text3)').attr('font-size', 9).text('Name hits');
  }

  onMount(() => { if ($namesData) drawDonut(); });
</script>

<div class="overview">
  <!-- Hero stats -->
  <div class="stat-grid">
    <div class="stat-card card">
      <div class="s-val">{$namesData?.meta.totalPassages.toLocaleString() ?? '…'}</div>
      <div class="s-lbl">Zohar passages</div>
    </div>
    <div class="stat-card card">
      <div class="s-val">{$namesData?.meta.totalWords.toLocaleString() ?? '…'}</div>
      <div class="s-lbl">Aramaic/Hebrew words</div>
    </div>
    <div class="stat-card card">
      <div class="s-val gold">{$namesData?.meta.totalHits.toLocaleString() ?? '…'}</div>
      <div class="s-lbl">72-Name gematria hits</div>
    </div>
    <div class="stat-card card">
      <div class="s-val cyan">{$fibData?.metadata.totalRuns.toLocaleString() ?? '…'}</div>
      <div class="s-lbl">Fibonacci runs detected</div>
    </div>
  </div>

  <div class="body-row">
    <!-- Sefirot donut -->
    <div class="donut-wrap card">
      <div class="section-label">Sefirot Group Dominance</div>
      <svg bind:this={donutEl} style="width:220px;height:220px;display:block;margin:auto" />
      <div class="legend">
        {#each GROUP_META as gm, i}
          <div class="leg-row">
            <span class="leg-dot" style="background:{gm.cssVar}"></span>
            <span class="leg-name">{gm.label}</span>
            <span class="leg-pct">{($namesData?.groupTotals[i]?.pct ?? 0).toFixed(1)}%</span>
          </div>
        {/each}
      </div>
    </div>

    <!-- Quick insights -->
    <div class="insights card">
      <div class="section-label">Key Findings</div>

      <div class="insight">
        <span class="i-icon gold">◆</span>
        <div>
          <strong>Chesed (Mercy) dominates every parasha</strong>
          — The Zohar's language is saturated with the gematria signature of Divine Mercy (21.8% of all Name hits), universally outranking Judgment in every section.
        </div>
      </div>

      <div class="insight">
        <span class="i-icon" style="color:var(--purple)">◆</span>
        <div>
          <strong>Yelahiah (#44) is the most-present Name</strong>
          — 11,244 hits. "War, justice &amp; victory in righteous battle." The energy of divine combat pervades Zohar literature.
        </div>
      </div>

      <div class="insight">
        <span class="i-icon" style="color:var(--cyan)">◆</span>
        <div>
          <strong>Fibonacci density peaks in הקדמה (Introduction)</strong>
          — 82 runs per 10k words. The Zohar's own preface encodes the golden ratio most densely of all.
        </div>
      </div>

      <div class="insight">
        <span class="i-icon" style="color:var(--green)">◆</span>
        <div>
          <strong>11 consecutive Names cluster on single folios</strong>
          — ח"ג קסח/ב (Va'era) holds Names #62–#72 together, ending with Mumiah (#72, "Completion") as the final divine resonance.
        </div>
      </div>

      <div class="insight">
        <span class="i-icon" style="color:var(--gold)">◆</span>
        <div>
          <strong>אמת (Truth) enrichment: 2.32× near Fibonacci runs</strong>
          — The strongest term-enrichment signal. Where numbers encode growth patterns, truth is being spoken.
        </div>
      </div>
    </div>
  </div>

  <!-- Sacred equations -->
  {#if $seqData?.sacredEquations?.length}
    <div class="equations card">
      <div class="section-label">Sacred Equations — All Verified in Corpus</div>
      <div class="eq-list">
        {#each ($seqData.sacredEquations ?? []).slice(0, 6) as eq}
          <div class="eq-chip" class:verified={eq.verified}>
            <span class="heb">{eq.lhs}</span>
            <span class="op">=</span>
            <span class="num">{eq.lhsValue}</span>
            <span class="op">·</span>
            <span class="heb">{eq.rhs}</span>
            <span class="op">=</span>
            <span class="num">{eq.rhsValue}</span>
            {#if eq.verified}<span class="check">✓</span>{/if}
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <!-- Navigate -->
  <div class="nav-cards">
    {#each NAV_CARDS as item}
      <button class="nav-card card" on:click={() => activeTab.set(item.tab)}>
        <div class="nav-icon" style="color:{item.color}">{item.icon}</div>
        <div class="nav-label">{item.label}</div>
        <div class="nav-desc">{item.desc}</div>
      </button>
    {/each}
  </div>
</div>

<style>
  .overview { display:flex; flex-direction:column; gap:16px; padding:16px; overflow-y:auto; height:100%; }

  .stat-grid { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  .stat-card { padding:14px 16px; text-align:center; }
  .s-val { font-size:22px; font-weight:700; color:var(--text); }
  .s-val.gold { color:var(--gold); }
  .s-val.cyan { color:var(--cyan); }
  .s-lbl { font-size:11px; color:var(--text3); margin-top:2px; }

  .body-row { display:grid; grid-template-columns:260px 1fr; gap:14px; }

  .donut-wrap { padding:14px; }
  .legend { display:flex; flex-direction:column; gap:4px; margin-top:10px; }
  .leg-row { display:flex; align-items:center; gap:6px; }
  .leg-dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
  .leg-name { flex:1; font-size:11px; color:var(--text2); }
  .leg-pct { font-size:11px; color:var(--text3); }

  .insights { padding:14px; display:flex; flex-direction:column; gap:10px; overflow-y:auto; }
  .insight { display:flex; gap:10px; font-size:12.5px; color:var(--text2); line-height:1.5; }
  .i-icon { font-size:14px; flex-shrink:0; margin-top:2px; }
  .insight strong { color:var(--text); }

  .equations { padding:12px 14px; }
  .eq-list { display:flex; flex-wrap:wrap; gap:8px; margin-top:8px; }
  .eq-chip {
    display:flex; align-items:center; gap:5px;
    background:var(--bg3); border:1px solid var(--border);
    border-radius:var(--radius-sm); padding:5px 10px; font-size:12px;
  }
  .eq-chip.verified { border-color:rgba(74,222,128,0.3); }
  .eq-chip .op { color:var(--text3); }
  .eq-chip .num { color:var(--gold); font-weight:600; }
  .eq-chip .check { color:var(--green); margin-left:3px; }

  .nav-cards { display:grid; grid-template-columns:repeat(4,1fr); gap:10px; }
  .nav-card { padding:14px; text-align:left; cursor:pointer; transition:transform 0.15s; }
  .nav-card:hover { transform:translateY(-2px); }
  .nav-icon { font-size:22px; margin-bottom:6px; }
  .nav-label { font-size:13px; font-weight:600; color:var(--text); margin-bottom:3px; }
  .nav-desc { font-size:11px; color:var(--text3); }

  .section-label { font-size:11px; font-weight:600; color:var(--text3); text-transform:uppercase; letter-spacing:0.06em; margin-bottom:8px; }
</style>
