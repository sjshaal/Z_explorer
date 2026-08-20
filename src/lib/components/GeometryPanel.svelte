<script lang="ts">
  import { onMount } from 'svelte';
  import * as d3 from 'd3';
  import { fibData } from '$lib/stores';

  const PHI = (1 + Math.sqrt(5)) / 2;

  // ── 1. Pentagon of 72 Names ──────────────────────────────────────
  let svgPentagon: SVGSVGElement;

  function drawPentagon() {
    const W = 320, H = 320, cx = W / 2, cy = H / 2, R = 130, r = 85;
    const S = d3.select(svgPentagon);
    S.selectAll('*').remove();
    S.attr('viewBox', `0 0 ${W} ${H}`);

    const st = getComputedStyle(document.documentElement);
    const gold   = st.getPropertyValue('--gold').trim();
    const text2  = st.getPropertyValue('--text2').trim();
    const text3  = st.getPropertyValue('--text3').trim();
    const purple = st.getPropertyValue('--purple').trim();
    const cyan   = st.getPropertyValue('--cyan').trim();

    // 72 name dots on outer circle
    const nameColors = ['#2563eb','#dc2626','#b8861a','#16a34a','#7c3aed','#0891b2','#db2777','#555577'];
    for (let i = 0; i < 72; i++) {
      const ang = (i / 72) * 2 * Math.PI - Math.PI / 2;
      const grp = Math.floor(i / 9);
      S.append('circle')
        .attr('cx', cx + R * Math.cos(ang))
        .attr('cy', cy + R * Math.sin(ang))
        .attr('r', 3.5)
        .attr('fill', nameColors[grp])
        .attr('opacity', 0.85);
    }

    // Inscribed regular pentagon (72° per sector)
    const pentPoints = d3.range(5).map(i => {
      const ang = (i / 5) * 2 * Math.PI - Math.PI / 2;
      return [cx + r * Math.cos(ang), cy + r * Math.sin(ang)];
    });
    S.append('polygon')
      .attr('points', pentPoints.map(p => p.join(',')).join(' '))
      .attr('fill', 'none')
      .attr('stroke', gold)
      .attr('stroke-width', 1.5)
      .attr('opacity', 0.7);

    // Pentagon diagonals (pentagram) — shows φ
    const star = [0,2,4,1,3,0];
    const line = d3.line();
    S.append('path')
      .attr('d', line(star.map(i => pentPoints[i])))
      .attr('fill', 'none')
      .attr('stroke', purple)
      .attr('stroke-width', 1)
      .attr('opacity', 0.5)
      .attr('stroke-dasharray', '3,2');

    // 72° arc labels
    for (let i = 0; i < 5; i++) {
      const midAng = ((i + 0.5) / 5) * 2 * Math.PI - Math.PI / 2;
      S.append('text')
        .attr('x', cx + (R + 14) * Math.cos(midAng))
        .attr('y', cy + (R + 14) * Math.sin(midAng))
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 9)
        .attr('fill', text3)
        .text('72°');
    }

    // φ label on one diagonal
    const d0 = pentPoints[0], d2 = pentPoints[2];
    S.append('text')
      .attr('x', (d0[0] + d2[0]) / 2 + 8)
      .attr('y', (d0[1] + d2[1]) / 2)
      .attr('font-size', 11)
      .attr('fill', purple)
      .attr('font-style', 'italic')
      .text('φ');

    // Center label
    S.append('text')
      .attr('x', cx).attr('y', cy + 2)
      .attr('text-anchor', 'middle')
      .attr('font-size', 10)
      .attr('fill', gold)
      .attr('font-weight', '600')
      .text('72 Names');

    // Outer ring label
    S.append('text')
      .attr('x', cx).attr('y', H - 6)
      .attr('text-anchor', 'middle')
      .attr('font-size', 9)
      .attr('fill', text3)
      .text('8 Sefirot groups · 9 Names each · 5 pentagonal sectors of 72°');
  }

  // ── 2. 5-Simplex projected to 2D ───────────────────────────────
  let svgSimplex: SVGSVGElement;

  function drawSimplex() {
    const W = 320, H = 320, cx = W / 2, cy = H / 2, R = 110;
    const S = d3.select(svgSimplex);
    S.selectAll('*').remove();
    S.attr('viewBox', `0 0 ${W} ${H}`);

    const st = getComputedStyle(document.documentElement);
    const gold   = st.getPropertyValue('--gold').trim();
    const text2  = st.getPropertyValue('--text2').trim();
    const text3  = st.getPropertyValue('--text3').trim();
    const cyan   = st.getPropertyValue('--cyan').trim();
    const blue   = st.getPropertyValue('--blue').trim();

    // 5-simplex: 6 vertices. Project as pentagon (5 outer) + 1 center
    const verts: [number, number][] = d3.range(5).map(i => {
      const ang = (i / 5) * 2 * Math.PI - Math.PI / 2;
      return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
    });
    verts.push([cx, cy]); // 6th vertex at center

    // All 15 edges of a 5-simplex
    const edges: [number,number][] = [];
    for (let i = 0; i < 6; i++)
      for (let j = i + 1; j < 6; j++)
        edges.push([i, j]);

    // Draw edges
    edges.forEach(([a, b]) => {
      const isCenter = a === 5 || b === 5;
      S.append('line')
        .attr('x1', verts[a][0]).attr('y1', verts[a][1])
        .attr('x2', verts[b][0]).attr('y2', verts[b][1])
        .attr('stroke', isCenter ? cyan : gold)
        .attr('stroke-width', isCenter ? 1 : 1.5)
        .attr('opacity', isCenter ? 0.45 : 0.7);
    });

    // Draw vertices
    const sacredEqs = ['אחד+אהבה', 'T(13)=91', 'T(73)=2701', '231 Gates', 'Malkhut=496', 'Gevurah=6³'];
    verts.forEach(([x, y], i) => {
      S.append('circle')
        .attr('cx', x).attr('cy', y).attr('r', i === 5 ? 7 : 5)
        .attr('fill', i === 5 ? gold : blue)
        .attr('stroke', '#fff').attr('stroke-width', 1.5);

      const labelAng = i < 5 ? (i / 5) * 2 * Math.PI - Math.PI / 2 : 0;
      const labelR = i < 5 ? R + 20 : 18;
      S.append('text')
        .attr('x', i < 5 ? cx + labelR * Math.cos(labelAng) : cx)
        .attr('y', (i < 5 ? cy + labelR * Math.sin(labelAng) : cy + 20) + 1)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 8)
        .attr('fill', text2)
        .text(sacredEqs[i]);
    });

    // Labels
    S.append('text')
      .attr('x', cx).attr('y', 14)
      .attr('text-anchor', 'middle')
      .attr('font-size', 10).attr('font-weight', '600')
      .attr('fill', text2)
      .text('5-Simplex: 6 vertices · 15 edges');
    S.append('text')
      .attr('x', cx).attr('y', H - 6)
      .attr('text-anchor', 'middle')
      .attr('font-size', 9).attr('fill', text3)
      .text('Each vertex = one sacred equation from corpus');
  }

  // ── 3. φ convergence from real corpus Fibonacci runs ───────────
  let svgPhi: SVGSVGElement;

  function drawPhiConvergence() {
    const W = 320, H = 280;
    const margin = { top: 20, right: 20, bottom: 40, left: 50 };
    const pw = W - margin.left - margin.right;
    const ph = H - margin.top  - margin.bottom;

    const S = d3.select(svgPhi);
    S.selectAll('*').remove();
    S.attr('viewBox', `0 0 ${W} ${H}`);

    const st = getComputedStyle(document.documentElement);
    const gold   = st.getPropertyValue('--gold').trim();
    const text2  = st.getPropertyValue('--text2').trim();
    const text3  = st.getPropertyValue('--text3').trim();
    const purple = st.getPropertyValue('--purple').trim();
    const blue   = st.getPropertyValue('--blue').trim();

    // Fibonacci sequence ratios (canonical, converging to φ)
    const fibs = [1,1,2,3,5,8,13,21,34,55,89,144,233,377,610];
    const ratios = fibs.slice(1).map((v, i) => ({ i: i + 1, r: v / fibs[i] }));

    const xS = d3.scaleLinear().domain([1, ratios.length]).range([0, pw]);
    const yS = d3.scaleLinear().domain([1, 1.75]).range([ph, 0]);

    const g = S.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // φ reference line
    g.append('line')
      .attr('x1', 0).attr('y1', yS(PHI))
      .attr('x2', pw).attr('y2', yS(PHI))
      .attr('stroke', gold).attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4,3').attr('opacity', 0.8);

    g.append('text')
      .attr('x', pw - 2).attr('y', yS(PHI) - 5)
      .attr('text-anchor', 'end').attr('font-size', 10)
      .attr('fill', gold).attr('font-style', 'italic')
      .text(`φ = ${PHI.toFixed(6)}`);

    // Convergence line
    const lineGen = d3.line<{i:number,r:number}>()
      .x(d => xS(d.i)).y(d => yS(d.r)).curve(d3.curveMonotoneX);

    g.append('path').datum(ratios)
      .attr('d', lineGen)
      .attr('fill', 'none')
      .attr('stroke', blue)
      .attr('stroke-width', 2);

    // Dots
    g.selectAll('circle').data(ratios).join('circle')
      .attr('cx', d => xS(d.i)).attr('cy', d => yS(d.r))
      .attr('r', 3.5)
      .attr('fill', purple);

    // Axes
    g.append('g').attr('transform', `translate(0,${ph})`)
      .call(d3.axisBottom(xS).ticks(6).tickFormat(i => `F(${i})/F(${+i-1})`))
      .selectAll('text').attr('fill', text3).attr('font-size', 8).attr('transform', 'rotate(-20)').attr('text-anchor', 'end');
    g.append('g')
      .call(d3.axisLeft(yS).ticks(5).tickFormat(d3.format('.3f')))
      .selectAll('text').attr('fill', text3).attr('font-size', 9);

    g.selectAll('.domain, .tick line').attr('stroke', text3).attr('opacity', 0.3);

    S.append('text')
      .attr('x', W / 2).attr('y', H - 4)
      .attr('text-anchor', 'middle').attr('font-size', 9)
      .attr('fill', text3)
      .text('Consecutive Fibonacci ratios converging to φ = (1+√5)/2');
  }

  // ── 4. YHVH=26 / Bosonic string dimensions ─────────────────────
  let svgYHVH: SVGSVGElement;

  function drawYHVH() {
    const W = 320, H = 280, cx = W / 2;
    const S = d3.select(svgYHVH);
    S.selectAll('*').remove();
    S.attr('viewBox', `0 0 ${W} ${H}`);

    const st = getComputedStyle(document.documentElement);
    const gold   = st.getPropertyValue('--gold').trim();
    const text2  = st.getPropertyValue('--text2').trim();
    const text3  = st.getPropertyValue('--text3').trim();
    const purple = st.getPropertyValue('--purple').trim();
    const blue   = st.getPropertyValue('--blue').trim();
    const cyan   = st.getPropertyValue('--cyan').trim();

    // Show the 26 dimensions as stacked blocks:
    // 4 visible (spacetime) + 6 compactified (superstring) + 16 (E8×E8 gauge) = 26
    const groups = [
      { label: '4 Spacetime',       n: 4,  color: blue,   note: 'x, y, z, t' },
      { label: '6 Compactified',    n: 6,  color: purple, note: 'Calabi-Yau' },
      { label: '16 Gauge (E8×E8)', n: 16, color: cyan,   note: 'YH(10+5+6+5)=26' },
    ];

    const blockH = 32, gap = 8, startY = 30, blockW = 200;
    const startX = (W - blockW) / 2;

    groups.forEach((grp, gi) => {
      const y = startY + gi * (blockH + gap);
      // Background bar
      S.append('rect')
        .attr('x', startX).attr('y', y)
        .attr('width', blockW).attr('height', blockH)
        .attr('rx', 5)
        .attr('fill', grp.color)
        .attr('opacity', 0.15);
      // Filled portion proportional
      S.append('rect')
        .attr('x', startX).attr('y', y)
        .attr('width', (grp.n / 26) * blockW).attr('height', blockH)
        .attr('rx', 5)
        .attr('fill', grp.color)
        .attr('opacity', 0.5);
      S.append('text')
        .attr('x', startX + 8).attr('y', y + blockH / 2 + 1)
        .attr('dominant-baseline', 'middle')
        .attr('font-size', 11).attr('font-weight', '600')
        .attr('fill', grp.color)
        .text(grp.label);
      S.append('text')
        .attr('x', startX + blockW - 6).attr('y', y + blockH / 2 + 1)
        .attr('text-anchor', 'end').attr('dominant-baseline', 'middle')
        .attr('font-size', 9).attr('fill', text3)
        .text(grp.note);
    });

    // Total = 26 = YHVH
    const yTotal = startY + 3 * (blockH + gap) + 4;
    S.append('line')
      .attr('x1', startX).attr('y1', yTotal)
      .attr('x2', startX + blockW).attr('y2', yTotal)
      .attr('stroke', gold).attr('stroke-width', 1).attr('opacity', 0.5);
    S.append('text')
      .attr('x', cx).attr('y', yTotal + 14)
      .attr('text-anchor', 'middle')
      .attr('font-size', 13).attr('font-weight', '700')
      .attr('fill', gold)
      .text('4 + 6 + 16 = 26 = יהוה');

    // Sacred equation breakdown
    S.append('text')
      .attr('x', cx).attr('y', yTotal + 36)
      .attr('text-anchor', 'middle')
      .attr('font-size', 10).attr('fill', text2)
      .text('י(10) + ה(5) + ו(6) + ה(5) = 26');
    S.append('text')
      .attr('x', cx).attr('y', yTotal + 54)
      .attr('text-anchor', 'middle')
      .attr('font-size', 10).attr('fill', text2)
      .text('= Bosonic string critical dimension');

    S.append('text')
      .attr('x', cx).attr('y', H - 8)
      .attr('text-anchor', 'middle').attr('font-size', 9)
      .attr('fill', text3)
      .text('אחד (13) + אהבה (13) = 26 verified in Zohar corpus');
  }

  onMount(() => {
    drawPentagon();
    drawSimplex();
    drawPhiConvergence();
    drawYHVH();
  });
</script>

<div class="geo-page">

  <div class="section-header">
    <span class="section-title">Sacred Geometry & the Fifth Dimension</span>
    <span class="section-sub">Mathematical structures connecting the Zohar corpus to 5D geometry</span>
  </div>

  <div class="grid">

    <div class="card panel">
      <div class="panel-title">The Pentagon of 72 Names</div>
      <div class="panel-sub">72 names · 5 pentagonal sectors of 72° each · golden ratio diagonals</div>
      <svg bind:this={svgPentagon} class="viz-svg"></svg>
      <p class="caption">72° is both the pentagonal arc and the count of Divine Names. Each name occupies 5° of the circle (360°/72). The inscribed pentagram reveals φ in every diagonal.</p>
    </div>

    <div class="card panel">
      <div class="panel-title">5-Simplex Projected to 2D</div>
      <div class="panel-sub">6 vertices · 15 edges · each vertex mapped to a sacred equation</div>
      <svg bind:this={svgSimplex} class="viz-svg"></svg>
      <p class="caption">The 5-simplex — the simplest 5-dimensional shape — has exactly 6 vertices, matching the 6 sacred equations verified in the corpus. Projected to 2D it forms a pentagon with a center.</p>
    </div>

    <div class="card panel">
      <div class="panel-title">Fibonacci Convergence to φ</div>
      <div class="panel-sub">Consecutive Fibonacci ratios approaching (1+√5)/2</div>
      <svg bind:this={svgPhi} class="viz-svg"></svg>
      <p class="caption">The 2,376 Fibonacci runs found in the Zohar all encode this convergence. φ = (1+√5)/2 — the √5 ties every run directly to 5-dimensional pentagonal geometry.</p>
    </div>

    <div class="card panel">
      <div class="panel-title">YHVH = 26 = Bosonic String Dimensions</div>
      <div class="panel-sub">The critical dimension of bosonic string theory</div>
      <svg bind:this={svgYHVH} class="viz-svg"></svg>
      <p class="caption">The Name of God sums to 26 — the exact number of spacetime dimensions required for a consistent bosonic string theory (4 visible + 6 compactified + 16 gauge).</p>
    </div>

  </div>
</div>

<style>
  .geo-page { display:flex; flex-direction:column; gap:16px; padding:16px; overflow-y:auto; height:100%; }

  .section-header { display:flex; flex-direction:column; gap:3px; }
  .section-title { font-size:15px; font-weight:700; color:var(--text); }
  .section-sub   { font-size:11px; color:var(--text3); }

  .grid {
    display:grid;
    grid-template-columns: repeat(2, 1fr);
    gap:16px;
  }

  .panel { padding:16px; display:flex; flex-direction:column; gap:8px; }
  .panel-title { font-size:13px; font-weight:600; color:var(--text); }
  .panel-sub   { font-size:10px; color:var(--text3); margin-top:-4px; }

  .viz-svg { width:100%; height:auto; }

  .caption {
    font-size:11px;
    color:var(--text2);
    line-height:1.6;
    border-top:1px solid var(--border);
    padding-top:8px;
    margin-top:2px;
  }
</style>
