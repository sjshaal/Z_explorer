<script lang="ts">
  import { onMount } from 'svelte';
  import { namesData, fibData, GROUP_META } from '$lib/stores';

  const PHI          = (1 + Math.sqrt(5)) / 2;
  const GOLDEN_ANGLE = 2 * Math.PI / (PHI * PHI); // ≈ 137.508°

  const GROUP_COLORS = [
    '#2563eb','#dc2626','#b8861a','#16a34a',
    '#7c3aed','#0891b2','#db2777','#444466',
  ];

  function css(v: string) {
    return getComputedStyle(document.documentElement).getPropertyValue(v).trim();
  }

  // ── 1. Golden Sunflower of 72 Names ────────────────────────────
  // Names placed at golden-angle intervals (sunflower phyllotaxis).
  // Size = total corpus hits. Color = Sefirot group.
  let cvSunflower: HTMLCanvasElement;

  function drawSunflower() {
    const W = cvSunflower.width = cvSunflower.offsetWidth * devicePixelRatio;
    const H = cvSunflower.height = cvSunflower.offsetHeight * devicePixelRatio;
    const cx = W / 2, cy = H / 2;
    const ctx = cvSunflower.getContext('2d')!;

    ctx.fillStyle = css('--bg2');
    ctx.fillRect(0, 0, W, H);

    const names = $namesData?.nameStats ?? [];
    const maxHits = Math.max(...names.map(n => n.total));
    const spread  = Math.min(W, H) * 0.44 / Math.sqrt(names.length + 1);

    // faint golden spiral guide lines
    ctx.strokeStyle = `rgba(184,134,26,0.08)`;
    ctx.lineWidth   = 0.8;
    for (let s = 0; s < 13; s++) {
      ctx.beginPath();
      for (let t = 0; t < 72; t++) {
        const a = t * s * GOLDEN_ANGLE;
        const r = spread * Math.sqrt(t + 1);
        t === 0
          ? ctx.moveTo(cx + r * Math.cos(a), cy + r * Math.sin(a))
          : ctx.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a));
      }
      ctx.stroke();
    }

    // name dots
    names.forEach((nm, i) => {
      const angle = i * GOLDEN_ANGLE;
      const r     = spread * Math.sqrt(i + 1);
      const x     = cx + r * Math.cos(angle);
      const y     = cy + r * Math.sin(angle);
      const grp   = Math.floor((nm.n - 1) / 9);
      const size  = 2.5 + (nm.total / maxHits) * 10;
      const color = GROUP_COLORS[grp];

      // glow
      const grd = ctx.createRadialGradient(x, y, 0, x, y, size * 2);
      grd.addColorStop(0, color + 'cc');
      grd.addColorStop(1, color + '00');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(x, y, size * 2, 0, 2 * Math.PI);
      ctx.fill();

      // core dot
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fill();
      ctx.globalAlpha = 1;
    });

    // centre jewel
    const cGrd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 22);
    cGrd.addColorStop(0, '#e8d070');
    cGrd.addColorStop(1, '#b8861a00');
    ctx.fillStyle = cGrd;
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
    ctx.fill();
  }

  // ── 2. Gematria Rose ────────────────────────────────────────────
  // Each name drawn as a radial spoke at angle = gem/maxGem × 2π.
  // Length = total hits. Multiple harmonic overlays create a rose.
  let cvRose: HTMLCanvasElement;

  function drawRose() {
    const W = cvRose.width = cvRose.offsetWidth * devicePixelRatio;
    const H = cvRose.height = cvRose.offsetHeight * devicePixelRatio;
    const cx = W / 2, cy = H / 2;
    const ctx = cvRose.getContext('2d')!;

    ctx.fillStyle = css('--bg2');
    ctx.fillRect(0, 0, W, H);

    const names   = $namesData?.nameStats ?? [];
    const maxGem  = Math.max(...names.map(n => n.gem));
    const maxHits = Math.max(...names.map(n => n.total));
    const maxR    = Math.min(W, H) * 0.44;

    // draw Fibonacci-radius rings as faint guides
    [1,1,2,3,5,8,13,21].forEach(f => {
      const r = (f / 21) * maxR;
      ctx.strokeStyle = `rgba(184,134,26,0.07)`;
      ctx.lineWidth   = 0.7;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.stroke();
    });

    // draw spokes — three harmonics (1×, φ×, φ²× the base angle)
    const harmonics = [1, PHI, PHI * PHI];
    names.forEach(nm => {
      const grp   = Math.floor((nm.n - 1) / 9);
      const color = GROUP_COLORS[grp];
      const R     = (nm.total / maxHits) * maxR;

      harmonics.forEach((h, hi) => {
        const angle = (nm.gem / maxGem) * 2 * Math.PI * h;
        const alpha = hi === 0 ? 0.7 : hi === 1 ? 0.35 : 0.18;

        ctx.strokeStyle = color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth   = hi === 0 ? 1.2 : 0.7;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + R * Math.cos(angle), cy + R * Math.sin(angle));
        ctx.stroke();
      });
    });
    ctx.globalAlpha = 1;

    // centre
    const cGrd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18);
    cGrd.addColorStop(0, '#ffffffcc');
    cGrd.addColorStop(1, '#ffffff00');
    ctx.fillStyle = cGrd;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, 2 * Math.PI);
    ctx.fill();
  }

  // ── 3. Fibonacci Nebula ─────────────────────────────────────────
  // Each parasha's Fibonacci density placed at golden-angle intervals
  // like a galaxy. Higher density = brighter / larger cloud.
  let cvNebula: HTMLCanvasElement;

  function drawNebula() {
    const W = cvNebula.width = cvNebula.offsetWidth * devicePixelRatio;
    const H = cvNebula.height = cvNebula.offsetHeight * devicePixelRatio;
    const cx = W / 2, cy = H / 2;
    const ctx = cvNebula.getContext('2d')!;

    ctx.fillStyle = css('--bg2');
    ctx.fillRect(0, 0, W, H);

    const sections = $fibData?.sectionDensity ?? [];
    if (!sections.length) return;

    const maxDens = Math.max(...sections.map(s => s.density));
    const maxRuns = Math.max(...sections.map(s => s.runs));
    const maxR    = Math.min(W, H) * 0.44;

    // starfield background
    ctx.fillStyle = `rgba(180,134,26,0.18)`;
    for (let i = 0; i < 180; i++) {
      const sx = Math.random() * W;
      const sy = Math.random() * H;
      const sr = Math.random() * 0.8 + 0.2;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, 2 * Math.PI);
      ctx.fill();
    }

    // parasha nebulae at golden-angle intervals
    sections.forEach((sec, i) => {
      const angle    = i * GOLDEN_ANGLE;
      const r        = maxR * 0.15 + maxR * 0.7 * Math.sqrt(i + 1) / Math.sqrt(sections.length);
      const x        = cx + r * Math.cos(angle);
      const y        = cy + r * Math.sin(angle);
      const intensity = sec.density / maxDens;
      const size     = 6 + intensity * 40;

      // nebula glow
      const hue = 200 + i * (360 / sections.length);
      const nebulaGrd = ctx.createRadialGradient(x, y, 0, x, y, size);
      nebulaGrd.addColorStop(0, `hsla(${hue},70%,75%,${0.5 * intensity + 0.1})`);
      nebulaGrd.addColorStop(0.4, `hsla(${hue},60%,55%,${0.25 * intensity})`);
      nebulaGrd.addColorStop(1, `hsla(${hue},50%,40%,0)`);
      ctx.fillStyle = nebulaGrd;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, 2 * Math.PI);
      ctx.fill();

      // core star
      ctx.fillStyle = `hsla(${hue},80%,90%,${0.6 + 0.4 * intensity})`;
      ctx.beginPath();
      ctx.arc(x, y, 1.5 + intensity * 3, 0, 2 * Math.PI);
      ctx.fill();
    });

    // galactic core
    const coreGrd = ctx.createRadialGradient(cx, cy, 0, cx, cy, 35);
    coreGrd.addColorStop(0, 'rgba(255,240,180,0.9)');
    coreGrd.addColorStop(0.4, 'rgba(232,166,52,0.4)');
    coreGrd.addColorStop(1, 'rgba(232,166,52,0)');
    ctx.fillStyle = coreGrd;
    ctx.beginPath();
    ctx.arc(cx, cy, 35, 0, 2 * Math.PI);
    ctx.fill();
  }

  function drawAll() {
    if (cvSunflower && $namesData) drawSunflower();
    if (cvRose      && $namesData) drawRose();
    if (cvNebula    && $fibData)   drawNebula();
  }

  onMount(() => {
    // wait one tick for layout to measure canvas sizes
    requestAnimationFrame(drawAll);
    window.addEventListener('resize', drawAll);
    return () => window.removeEventListener('resize', drawAll);
  });

  $: if ($namesData || $fibData) requestAnimationFrame(drawAll);

  // download helper
  function download(cv: HTMLCanvasElement, name: string) {
    const a = document.createElement('a');
    a.href = cv.toDataURL('image/png');
    a.download = `zohar-${name}.png`;
    a.click();
  }
</script>

<div class="art-page">

  <div class="section-header">
    <span class="section-title">Zohar Generative Art</span>
    <span class="section-sub">Three artworks drawn entirely from corpus data · click ↓ to download as PNG</span>
  </div>

  <div class="art-grid">

    <div class="art-card card">
      <div class="art-meta">
        <span class="art-title">Golden Sunflower of 72 Names</span>
        <button class="dl-btn" on:click={() => download(cvSunflower, 'sunflower')}>↓ PNG</button>
      </div>
      <canvas bind:this={cvSunflower} class="art-canvas"></canvas>
      <p class="art-caption">72 names placed at 137.5° (the golden angle) intervals — the same pattern sunflowers and pine cones use to pack seeds. Dot size = corpus hits. Color = Sefirot group. The spiral arms emerge naturally from φ.</p>
    </div>

    <div class="art-card card">
      <div class="art-meta">
        <span class="art-title">Gematria Rose</span>
        <button class="dl-btn" on:click={() => download(cvRose, 'rose')}>↓ PNG</button>
      </div>
      <canvas bind:this={cvRose} class="art-canvas"></canvas>
      <p class="art-caption">Each name drawn as a radial spoke: angle = gematria value, length = total hits. Three overlapping harmonics (×1, ×φ, ×φ²) create the rose petals. Fibonacci rings mark the Fibonacci radii.</p>
    </div>

    <div class="art-card card">
      <div class="art-meta">
        <span class="art-title">Fibonacci Nebula</span>
        <button class="dl-btn" on:click={() => download(cvNebula, 'nebula')}>↓ PNG</button>
      </div>
      <canvas bind:this={cvNebula} class="art-canvas"></canvas>
      <p class="art-caption">Each parasha's Fibonacci density placed at golden-angle intervals from the centre — forming a galaxy. Brightness and cloud size = density score. Color cycles across the parasha spectrum.</p>
    </div>

  </div>

</div>

<style>
  .art-page { display:flex; flex-direction:column; gap:16px; padding:16px; overflow-y:auto; height:100%; }

  .section-header { display:flex; flex-direction:column; gap:3px; }
  .section-title { font-size:15px; font-weight:700; color:var(--text); }
  .section-sub   { font-size:11px; color:var(--text3); }

  .art-grid {
    display:grid;
    grid-template-columns: repeat(3, 1fr);
    gap:16px;
  }

  .art-card { padding:12px; display:flex; flex-direction:column; gap:8px; }

  .art-meta { display:flex; justify-content:space-between; align-items:center; }
  .art-title { font-size:12px; font-weight:600; color:var(--text); }

  .dl-btn {
    font-size:11px; padding:3px 10px; border-radius:99px;
    border:1px solid var(--border); background:transparent;
    color:var(--text3); cursor:pointer; transition:color 0.15s, border-color 0.15s;
  }
  .dl-btn:hover { color:var(--gold); border-color:var(--gold); }

  .art-canvas {
    width:100%;
    aspect-ratio:1;
    border-radius:var(--radius-sm);
    display:block;
  }

  .art-caption {
    font-size:10px; color:var(--text3); line-height:1.6;
    border-top:1px solid var(--border); padding-top:7px;
  }
</style>
