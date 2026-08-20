<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as d3 from 'd3';
  import { filteredNames, selectedName, hoveredName, GROUP_META, type DivineName } from '$lib/stores';

  export let width = 800;
  export let height = 600;

  let svg: SVGSVGElement;
  let sim: d3.Simulation<any, any>;

  const GROUP_COLORS = GROUP_META.map(g => g.cssVar);

  // Build nodes from filtered names
  $: nodes = $filteredNames.map(nm => ({
    ...nm,
    grp: Math.floor((nm.n - 1) / 9),
    r: 5 + Math.sqrt(nm.total / 80),
  }));

  // Build edges: connect names that share a parasha (top N connections)
  $: {
    if (svg && nodes.length) drawGraph(nodes);
  }

  function drawGraph(ns: typeof nodes) {
    if (!svg) return;
    d3.select(svg).selectAll('*').remove();

    const S = d3.select(svg);

    // Defs: radial glow filter
    const defs = S.append('defs');
    const filter = defs.append('filter').attr('id', 'glow');
    filter.append('feGaussianBlur').attr('stdDeviation', '3').attr('result', 'blur');
    const merge = filter.append('feMerge');
    merge.append('feMergeNode').attr('in', 'blur');
    merge.append('feMergeNode').attr('in', 'SourceGraphic');

    const g = S.append('g');

    // Zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.2, 4])
      .on('zoom', (e) => g.attr('transform', e.transform));
    S.call(zoom);

    // Build links: names sharing same parasha with ≥3 hits
    const links: { source: any; target: any; weight: number }[] = [];
    for (let i = 0; i < ns.length; i++) {
      for (let j = i + 1; j < ns.length; j++) {
        let shared = 0;
        for (const p of Object.keys(ns[i].byParasha)) {
          if (ns[j].byParasha[p]) shared += Math.min(ns[i].byParasha[p], ns[j].byParasha[p]);
        }
        if (shared >= 50) links.push({ source: ns[i].n, target: ns[j].n, weight: shared });
      }
    }

    const nodeById = new Map(ns.map(n => [n.n, n]));

    // Force simulation
    if (sim) sim.stop();
    sim = d3.forceSimulation(ns as any)
      .force('link', d3.forceLink(links)
        .id((d: any) => d.n)
        .distance(d => 90 - Math.log1p((d as any).weight) * 4)
        .strength(0.3))
      .force('charge', d3.forceManyBody().strength(-120))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide((d: any) => d.r + 4));

    // Links
    const link = g.append('g')
      .selectAll('line')
      .data(links)
      .join('line')
      .attr('stroke', 'rgba(232,166,52,0.12)')
      .attr('stroke-width', d => Math.min(Math.log1p(d.weight) * 0.4, 2));

    // Node groups
    const node = g.append('g')
      .selectAll('g')
      .data(ns as any)
      .join('g')
      .attr('cursor', 'pointer')
      .call(d3.drag<any, any>()
        .on('start', (e, d) => { if (!e.active) sim.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag',  (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on('end',   (e, d) => { if (!e.active) sim.alphaTarget(0); d.fx = null; d.fy = null; }))
      .on('click',  (_, d) => selectedName.set(d as DivineName))
      .on('mouseenter', (_, d) => hoveredName.set(d as DivineName))
      .on('mouseleave', () => hoveredName.set(null));

    // Outer ring
    node.append('circle')
      .attr('r', (d: any) => d.r + 3)
      .attr('fill', 'none')
      .attr('stroke', (d: any) => GROUP_COLORS[d.grp] ?? '#fff')
      .attr('stroke-width', 1)
      .attr('opacity', 0.35);

    // Main circle
    node.append('circle')
      .attr('r', (d: any) => d.r)
      .attr('fill', (d: any) => GROUP_COLORS[d.grp] ?? '#fff')
      .attr('fill-opacity', 0.2)
      .attr('stroke', (d: any) => GROUP_COLORS[d.grp] ?? '#fff')
      .attr('stroke-width', 1.5)
      .attr('filter', 'url(#glow)');

    // Name number label
    node.append('text')
      .text((d: any) => d.n)
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'central')
      .attr('font-size', (d: any) => Math.max(8, d.r * 0.9))
      .attr('fill', '#e8e8f0')
      .attr('font-family', 'Inter, sans-serif')
      .attr('pointer-events', 'none');

    // Hebrew label (only if node is large enough)
    node.append('text')
      .text((d: any) => d.r > 12 ? d.heb : '')
      .attr('text-anchor', 'middle')
      .attr('y', (d: any) => d.r + 14)
      .attr('font-size', 11)
      .attr('fill', 'rgba(232,232,240,0.7)')
      .attr('font-family', "'Noto Serif Hebrew', serif")
      .attr('pointer-events', 'none');

    // Tick
    sim.on('tick', () => {
      link
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
    });
  }

  onMount(() => { if (nodes.length) drawGraph(nodes); });
  onDestroy(() => { if (sim) sim.stop(); });
</script>

<svg bind:this={svg} {width} {height} style="display:block;width:100%;height:100%;background:transparent;" />
