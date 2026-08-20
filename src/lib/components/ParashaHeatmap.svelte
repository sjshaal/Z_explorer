<script lang="ts">
  import { onMount } from 'svelte';
  import * as d3 from 'd3';
  import { namesData, GROUP_META } from '$lib/stores';

  export let width  = 800;
  export let height = 560;

  let svg: SVGSVGElement;

  $: if (svg && $namesData) draw();

  function draw() {
    if (!svg || !$namesData) return;
    d3.select(svg).selectAll('*').remove();
    const S = d3.select(svg);

    // Build matrix: parasha × sefirot-group
    const parashas = [...new Set(
      $namesData.nameStats.flatMap(n => Object.keys(n.byParasha))
    )].sort();

    const groupLabels = GROUP_META.map(g => g.label);
    const matrix: { p: string; g: number; v: number }[] = [];

    for (const p of parashas) {
      for (let gi = 0; gi < 8; gi++) {
        const names = $namesData.nameStats.filter(n => Math.floor((n.n - 1) / 9) === gi);
        const v = names.reduce((s, n) => s + (n.byParasha[p] ?? 0), 0);
        matrix.push({ p, g: gi, v });
      }
    }

    const margin = { top: 20, right: 20, bottom: 110, left: 130 };
    const W = width  - margin.left - margin.right;
    const H = height - margin.top  - margin.bottom;

    const g = S.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xScale = d3.scaleBand().domain(groupLabels).range([0, W]).padding(0.05);
    const yScale = d3.scaleBand().domain(parashas).range([0, H]).padding(0.05);

    const maxVal = d3.max(matrix, d => d.v) ?? 1;
    const style = getComputedStyle(document.documentElement);
    const cLow  = style.getPropertyValue('--bg3').trim()  || '#e8e4d8';
    const cHigh = style.getPropertyValue('--gold').trim() || '#b8861a';
    const colorScale = d3.scaleSequential(
      [0, maxVal],
      d3.interpolateRgb(cLow, cHigh)
    );

    // Cells
    g.selectAll('rect.cell')
      .data(matrix)
      .join('rect')
      .attr('class', 'cell')
      .attr('x', d => xScale(groupLabels[d.g]) ?? 0)
      .attr('y', d => yScale(d.p) ?? 0)
      .attr('width', xScale.bandwidth())
      .attr('height', yScale.bandwidth())
      .attr('fill', d => d.v > 0 ? colorScale(d.v) : 'var(--surface)')
      .attr('rx', 2)
      .attr('cursor', 'default')
      .append('title')
      .text(d => `${d.p} × ${groupLabels[d.g]}: ${d.v} hits`);

    // X-axis (groups)
    g.append('g')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(xScale).tickSize(0))
      .call(ax => ax.select('.domain').remove())
      .selectAll('text')
        .attr('fill', (_, i) => GROUP_META[i]?.cssVar ?? '#fff')
        .attr('font-size', 11)
        .attr('transform', 'rotate(-30)')
        .attr('text-anchor', 'end');

    // Y-axis (parashas)
    g.append('g')
      .call(d3.axisLeft(yScale).tickSize(0))
      .call(ax => ax.select('.domain').remove())
      .selectAll('text')
        .attr('fill', 'var(--text2)')
        .attr('font-family', "'Noto Serif Hebrew', serif")
        .attr('font-size', 11);

    // Color legend
    const lg = S.append('g').attr('transform', `translate(${margin.left},${height - 28})`);
    const lw = W;
    const grad = S.append('defs').append('linearGradient')
      .attr('id', 'heat-legend').attr('x1', '0').attr('x2', '1');
    grad.append('stop').attr('offset', '0%').attr('stop-color', cLow);
    grad.append('stop').attr('offset', '100%').attr('stop-color', cHigh);

    lg.append('rect').attr('width', lw).attr('height', 8).attr('rx', 4).attr('fill', 'url(#heat-legend)');
    lg.append('text').attr('y', 20).attr('fill', 'var(--text3)').attr('font-size', 10).text('0');
    lg.append('text').attr('x', lw).attr('y', 20).attr('text-anchor', 'end')
      .attr('fill', 'var(--text3)').attr('font-size', 10).text(`${maxVal} hits`);
    lg.append('text').attr('x', lw / 2).attr('y', 20).attr('text-anchor', 'middle')
      .attr('fill', 'var(--text2)').attr('font-size', 10).text('Name-gematria hits');
  }

  onMount(() => { if ($namesData) draw(); });
</script>

<svg bind:this={svg} {width} {height} style="display:block;width:100%;height:100%;background:transparent;" />
