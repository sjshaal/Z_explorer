<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as d3 from 'd3';
  import { filteredNames, selectedName, GROUP_META } from '$lib/stores';

  export let width = 800;
  export let height = 600;

  let svg: SVGSVGElement;
  const GROUP_COLORS = GROUP_META.map(g => g.cssVar);

  $: if (svg && $filteredNames.length) draw($filteredNames);

  function draw(names: typeof $filteredNames) {
    d3.select(svg).selectAll('*').remove();
    const S = d3.select(svg);

    // Build hierarchy: root → group → name
    const groups: Record<number, typeof names> = {};
    for (const nm of names) {
      const g = Math.floor((nm.n - 1) / 9);
      if (!groups[g]) groups[g] = [];
      groups[g].push(nm);
    }

    const root = d3.hierarchy({
      id: 'root', label: 'Zohar', children: Object.entries(groups).map(([gIdx, nms]) => ({
        id: `g${gIdx}`,
        label: GROUP_META[+gIdx]?.label ?? '',
        grp: +gIdx,
        children: nms.map(nm => ({ ...nm, id: `n${nm.n}`, label: nm.heb, leaf: true })),
      })),
    });

    root.sum((d: any) => d.leaf ? (d.total ?? 1) : 0);
    root.sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

    const treeLayout = d3.tree().size([height - 60, width - 200]);
    treeLayout(root as any);

    const g = S.append('g').attr('transform', 'translate(80,30)');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.3, 3])
      .on('zoom', e => g.attr('transform', e.transform));
    S.call(zoom);

    // Links
    g.append('g').selectAll('path')
      .data(root.links())
      .join('path')
      .attr('fill', 'none')
      .attr('stroke', 'rgba(232,166,52,0.15)')
      .attr('stroke-width', 1)
      .attr('d', d3.linkHorizontal<any,any>()
        .x((d: any) => d.y)
        .y((d: any) => d.x));

    // Nodes
    const node = g.append('g').selectAll('g')
      .data(root.descendants())
      .join('g')
      .attr('transform', (d: any) => `translate(${d.y},${d.x})`)
      .attr('cursor', (d: any) => d.data.leaf ? 'pointer' : 'default')
      .on('click', (_, d: any) => { if (d.data.leaf) selectedName.set(d.data); });

    // Circle
    node.append('circle')
      .attr('r', (d: any) => d.depth === 0 ? 9 : d.depth === 1 ? 7 : 5 + Math.sqrt((d.data.total ?? 0) / 120))
      .attr('fill', (d: any) => {
        if (d.depth === 0) return 'var(--gold)';
        const grp = d.data.grp ?? (d.parent?.data.grp ?? 0);
        return GROUP_COLORS[grp] ?? '#fff';
      })
      .attr('fill-opacity', (d: any) => d.depth < 2 ? 0.3 : 0.18)
      .attr('stroke', (d: any) => {
        if (d.depth === 0) return 'var(--gold)';
        const grp = d.data.grp ?? (d.parent?.data.grp ?? 0);
        return GROUP_COLORS[grp] ?? '#fff';
      })
      .attr('stroke-width', 1.5);

    // Labels
    node.append('text')
      .attr('x', (d: any) => d.children ? -10 : 10)
      .attr('dy', '0.32em')
      .attr('text-anchor', (d: any) => d.children ? 'end' : 'start')
      .attr('font-family', (d: any) => d.depth === 2 ? "'Noto Serif Hebrew', serif" : 'Inter, sans-serif')
      .attr('font-size', (d: any) => d.depth === 0 ? 13 : d.depth === 1 ? 12 : 11)
      .attr('fill', (d: any) => {
        if (d.depth === 0) return 'var(--gold)';
        if (d.depth === 1) { const grp = d.data.grp ?? 0; return GROUP_COLORS[grp]; }
        return 'rgba(232,232,240,0.8)';
      })
      .text((d: any) => {
        if (d.depth === 0) return 'Zohar';
        if (d.depth === 1) return d.data.label;
        return d.data.heb + ' #' + d.data.n;
      });
  }

  onMount(() => { if ($filteredNames.length) draw($filteredNames); });
</script>

<svg bind:this={svg} {width} {height} style="display:block;width:100%;height:100%;background:transparent;" />
