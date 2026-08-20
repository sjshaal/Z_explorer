<script lang="ts">
  import { onMount } from 'svelte';
  import * as d3 from 'd3';
  import { fibData } from '$lib/stores';

  export let width = 800;
  export let height = 520;

  let svg: SVGSVGElement;

  $: if (svg && $fibData) draw();

  function draw() {
    if (!svg || !$fibData) return;
    d3.select(svg).selectAll('*').remove();
    const S = d3.select(svg);

    const margin = { top: 36, right: 24, bottom: 100, left: 60 };
    const W = width  - margin.left - margin.right;
    const H = height - margin.top  - margin.bottom;

    const g = S.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const sections = $fibData.sectionDensity.slice(0, 20);

    const x = d3.scaleBand()
      .domain(sections.map(d => d.section))
      .range([0, W])
      .padding(0.22);

    const y = d3.scaleLinear()
      .domain([0, d3.max(sections, d => d.density) ?? 1])
      .nice()
      .range([H, 0]);

    // Background grid
    g.append('g').attr('class', 'grid')
      .call(d3.axisLeft(y).ticks(5).tickSize(-W).tickFormat(() => ''))
      .call(g2 => g2.select('.domain').remove())
      .call(g2 => g2.selectAll('line').attr('stroke', 'rgba(232,166,52,0.07)'));

    // Gold gradient per bar
    const defs = S.append('defs');
    defs.append('linearGradient')
      .attr('id', 'fib-bar-grad')
      .attr('x1', '0').attr('y1', '0').attr('x2', '0').attr('y2', '1')
      .selectAll('stop')
      .data([
        { offset: '0%',   color: '#e8a634', opacity: 0.85 },
        { offset: '100%', color: '#9d7ef5', opacity: 0.45 },
      ])
      .join('stop')
      .attr('offset', d => d.offset)
      .attr('stop-color', d => d.color)
      .attr('stop-opacity', d => d.opacity);

    // Bars
    g.selectAll('rect.bar')
      .data(sections)
      .join('rect')
      .attr('class', 'bar')
      .attr('x', d => x(d.section) ?? 0)
      .attr('y', d => y(d.density))
      .attr('width', x.bandwidth())
      .attr('height', d => H - y(d.density))
      .attr('fill', 'url(#fib-bar-grad)')
      .attr('rx', 4)
      .append('title')
      .text(d => `${d.section}\n${d.density.toFixed(2)} runs/10k words\n${d.runs} total runs`);

    // Run count dots
    const rScale = d3.scaleLinear()
      .domain([0, d3.max(sections, d => d.runs) ?? 1])
      .range([3, 10]);

    g.selectAll('circle.run-dot')
      .data(sections)
      .join('circle')
      .attr('class', 'run-dot')
      .attr('cx', d => (x(d.section) ?? 0) + x.bandwidth() / 2)
      .attr('cy', d => y(d.density) - 12)
      .attr('r', d => rScale(d.runs))
      .attr('fill', 'var(--cyan)')
      .attr('fill-opacity', 0.6)
      .attr('stroke', 'var(--cyan)')
      .attr('stroke-width', 1);

    // Axes
    g.append('g')
      .attr('transform', `translate(0,${H})`)
      .call(d3.axisBottom(x).tickSize(0))
      .call(g2 => g2.select('.domain').attr('stroke', 'rgba(232,166,52,0.2)'))
      .selectAll('text')
        .attr('transform', 'rotate(-38)')
        .attr('text-anchor', 'end')
        .attr('font-family', "'Noto Serif Hebrew', serif")
        .attr('font-size', 11)
        .attr('fill', 'var(--text2)');

    g.append('g')
      .call(d3.axisLeft(y).ticks(5))
      .call(g2 => g2.select('.domain').attr('stroke', 'rgba(232,166,52,0.2)'))
      .call(g2 => g2.selectAll('text').attr('fill', 'var(--text2)').attr('font-size', 11));

    // Y-axis label
    g.append('text')
      .attr('transform', 'rotate(-90)')
      .attr('x', -H / 2).attr('y', -46)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--text3)')
      .attr('font-size', 11)
      .text('Fibonacci runs per 10k words');

    // Chart title
    S.append('text')
      .attr('x', margin.left + W / 2).attr('y', 20)
      .attr('text-anchor', 'middle')
      .attr('fill', 'var(--gold)')
      .attr('font-size', 13)
      .attr('font-weight', 600)
      .text('Fibonacci Density by Parasha');

    // Enrichment terms legend — small horizontal bars
    const terms = ($fibData.enrichedTerms ?? [])
      .filter(t => t.enrichment > 1.0)
      .sort((a, b) => b.enrichment - a.enrichment)
      .slice(0, 8);

    if (terms.length) {
      const lx = W + margin.left + 10;
      const tg = S.append('g').attr('transform', `translate(${lx < width - 140 ? lx : 10},${margin.top + 10})`);
      tg.append('text').text('Term Enrichment near Fibonacci')
        .attr('fill', 'var(--text2)').attr('font-size', 10).attr('y', -4);

      const bScale = d3.scaleLinear().domain([0, 3]).range([0, 100]);
      terms.forEach((t, i) => {
        const row = tg.append('g').attr('transform', `translate(0,${i * 18 + 8})`);
        row.append('rect')
          .attr('width', bScale(t.enrichment))
          .attr('height', 10)
          .attr('rx', 3)
          .attr('fill', t.enrichment > 1.5 ? 'var(--gold)' : 'var(--cyan)')
          .attr('fill-opacity', 0.65);
        row.append('text')
          .attr('x', bScale(t.enrichment) + 5)
          .attr('y', 8)
          .attr('fill', 'var(--text)')
          .attr('font-size', 10)
          .text(`${t.label} (${t.enrichment.toFixed(2)}×)`);
      });
    }
  }

  onMount(() => { if ($fibData) draw(); });
</script>

<svg bind:this={svg} {width} {height} style="display:block;width:100%;height:100%;background:transparent;" />
