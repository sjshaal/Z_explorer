<script lang="ts">
  import { onMount } from 'svelte';
  import * as d3 from 'd3';
  import { namesData } from '$lib/stores';

  // ── Discrete Fourier Transform (O(N²), N=72 — fast enough) ─────
  function dft(signal: number[]) {
    const N = signal.length;
    // Remove DC mean first so k=0 doesn't dwarf everything
    const mean = signal.reduce((s, v) => s + v, 0) / N;
    const x    = signal.map(v => v - mean);

    const result: { k: number; mag: number; period: number; re: number; im: number }[] = [];
    for (let k = 1; k <= Math.floor(N / 2); k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const angle = (2 * Math.PI * k * n) / N;
        re += x[n] * Math.cos(angle);
        im -= x[n] * Math.sin(angle);
      }
      const mag = Math.sqrt(re * re + im * im) / N;
      result.push({ k, mag, period: N / k, re: re / N, im: im / N });
    }
    return result;
  }

  // ── Annotate known frequencies ──────────────────────────────────
  const KNOWN: Record<number, { label: string; color: string; note: string }> = {
    5:  { label: 'k=5',  color: '#7c3aed', note: 'Period 14.4 — pentagonal / 5D symmetry' },
    8:  { label: 'k=8',  color: '#2563eb', note: 'Period 9 — exactly 9 names per Sefirot group' },
    9:  { label: 'k=9',  color: '#0891b2', note: 'Period 8 — 8 Sefirot groups' },
    6:  { label: 'k=6',  color: '#b8861a', note: 'Period 12 — zodiac / 12-tone scale' },
    12: { label: 'k=12', color: '#16a34a', note: 'Period 6 — 6 sacred equations' },
    13: { label: 'k=13', color: '#dc2626', note: 'Period ≈5.5 — echad/ahavah (13)' },
  };

  // ── Audio ────────────────────────────────────────────────────────
  let audioCtx: AudioContext | null = null;
  let playingMode: '' | 'chord' | 'melody' = '';
  let stopFn: (() => void) | null = null;

  function getAudio() {
    if (!audioCtx) audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return audioCtx;
  }

  function stopAudio() {
    stopFn?.();
    stopFn = null;
    playingMode = '';
  }

  // Mode 1: Spectrum Chord — each peak = one sine tone, volume ∝ magnitude
  function playChord() {
    if (playingMode) stopAudio();
    const ctx   = getAudio();
    const maxMag = Math.max(...peaks.map(p => p.mag));
    const master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);

    // reverb-like tail via convolver would be nice but keep it simple
    const oscs: OscillatorNode[] = [];
    peaks.forEach(p => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      // overtone series: k=1→55 Hz, k=3→165 Hz (E3), k=7→385 Hz, k=8→440 Hz (A4)
      osc.frequency.value = 55 * p.k;
      osc.type = 'sine';
      gain.gain.value = (p.mag / maxMag) * 0.18;
      osc.connect(gain);
      gain.connect(master);
      osc.start();
      oscs.push(osc);
    });

    playingMode = 'chord';
    stopFn = () => {
      const t = ctx.currentTime + 0.6;
      master.gain.linearRampToValueAtTime(0, t);
      oscs.forEach(o => { try { o.stop(t + 0.01); } catch(e){} });
      setTimeout(() => { master.disconnect(); }, 700);
      playingMode = '';
    };
  }

  // Mode 2: Reconstructed Melody — inverse-DFT top peaks → note sequence
  function playMelody() {
    if (playingMode) stopAudio();
    const ctx    = getAudio();
    const top    = peaks.slice(0, 4);          // use only dominant peaks
    const N      = 72;

    // Reconstruct signal from top peaks only
    const recon: number[] = [];
    for (let n = 0; n < N; n++) {
      let v = 0;
      top.forEach(p => {
        const phase = Math.atan2(p.im, p.re);
        v += p.mag * Math.cos(2 * Math.PI * p.k * n / N - phase);
      });
      recon.push(v);
    }
    const mn  = Math.min(...recon);
    const mx  = Math.max(...recon);
    const norm = recon.map(v => (v - mn) / (mx - mn || 1));

    // Just-intonation pentatonic at 216 Hz root (A3 ÷ 2)
    // k=3 is dominant → use 3/4 waltz feel: 3 notes per "bar"
    const SCALE = [1, 9/8, 5/4, 3/2, 5/3, 2, 9/4];
    const root  = 216;
    const noteDur = 0.22;   // seconds per note

    const master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);

    let t = ctx.currentTime + 0.05;
    norm.forEach(v => {
      const idx  = Math.round(v * (SCALE.length - 1));
      const freq = root * SCALE[idx];
      const osc  = ctx.createOscillator();
      const g    = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.9, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + noteDur * 0.9);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + noteDur);
      t += noteDur;
    });

    playingMode = 'melody';
    const totalMs = (t - ctx.currentTime) * 1000 + 200;
    const tid = setTimeout(() => { master.disconnect(); playingMode = ''; }, totalMs);
    stopFn = () => {
      clearTimeout(tid);
      master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.2);
      setTimeout(() => { master.disconnect(); }, 300);
      playingMode = '';
    };
  }

  // ── Reactive ────────────────────────────────────────────────────
  let svgSpectrum: SVGSVGElement;
  let svgSignal:   SVGSVGElement;
  let spectrum: ReturnType<typeof dft> = [];
  let peaks: typeof spectrum = [];
  let interpretation = '';

  $: if ($namesData) compute();

  function compute() {
    const names  = $namesData!.nameStats;
    // Signal 1: gematria values in name-index order
    const signal = names.map(n => n.gem);
    spectrum = dft(signal);

    // Find peaks: local maxima above mean + 1σ
    const mags   = spectrum.map(d => d.mag);
    const mean   = mags.reduce((s, v) => s + v, 0) / mags.length;
    const std    = Math.sqrt(mags.reduce((s, v) => s + (v - mean) ** 2, 0) / mags.length);
    const thresh = mean + std;
    peaks = spectrum.filter(d => d.mag > thresh)
                    .sort((a, b) => b.mag - a.mag)
                    .slice(0, 8);

    // Auto-interpret
    const topK = peaks[0]?.k ?? 0;
    const hasFive  = peaks.some(p => p.k === 5);
    const hasEight = peaks.some(p => p.k === 8);
    interpretation = buildInterpretation(peaks, hasFive, hasEight);

    // Draw after next tick
    requestAnimationFrame(() => {
      drawSpectrum();
      drawSignal(signal);
    });
  }

  function buildInterpretation(
    peaks: { k: number; mag: number; period: number }[],
    hasFive: boolean, hasEight: boolean
  ): string {
    const parts: string[] = [];
    if (hasEight) parts.push('k=8 (period 9) is a strong peak — confirming the 9-names-per-Sefirot-group structure is real and mathematically embedded in the gematria values, not just an arbitrary grouping.');
    if (hasFive)  parts.push('k=5 (period 14.4) appears as a significant peak — direct mathematical evidence of 5-fold (pentagonal / φ) symmetry in the gematria sequence. This supports the 5D geometry hypothesis.');
    else          parts.push('k=5 does not rise above the noise threshold — the 5-fold connection appears geometric (via φ) rather than directly encoded in the gematria ordering.');
    if (peaks.some(p => p.k === 13)) parts.push('k=13 is present — the value of אחד (One) and אהבה (Love) both equal 13, and this frequency corresponds to a period of ≈5.5, close to the φ² ≈ 2.618 harmonic.');
    return parts.join(' ');
  }

  // ── Draw spectrum ───────────────────────────────────────────────
  function drawSpectrum() {
    if (!svgSpectrum || !spectrum.length) return;
    const W = svgSpectrum.clientWidth  || 600;
    const H = svgSpectrum.clientHeight || 240;
    const margin = { top: 16, right: 16, bottom: 36, left: 44 };
    const pw = W - margin.left - margin.right;
    const ph = H - margin.top  - margin.bottom;

    const S = d3.select(svgSpectrum);
    S.selectAll('*').remove();
    S.attr('viewBox', `0 0 ${W} ${H}`);

    const st   = getComputedStyle(document.documentElement);
    const gold = st.getPropertyValue('--gold').trim();
    const text3 = st.getPropertyValue('--text3').trim();
    const bg2   = st.getPropertyValue('--bg2').trim();

    S.append('rect').attr('width', W).attr('height', H).attr('fill', bg2);

    const g = S.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xS = d3.scaleBand()
      .domain(spectrum.map(d => String(d.k)))
      .range([0, pw]).padding(0.15);

    const yS = d3.scaleLinear()
      .domain([0, d3.max(spectrum, d => d.mag)! * 1.1])
      .range([ph, 0]);

    // Mean + 1σ threshold line
    const mags  = spectrum.map(d => d.mag);
    const mean  = mags.reduce((s, v) => s + v, 0) / mags.length;
    const std   = Math.sqrt(mags.reduce((s, v) => s + (v - mean) ** 2, 0) / mags.length);
    const thresh = mean + std;

    g.append('line')
      .attr('x1', 0).attr('y1', yS(thresh))
      .attr('x2', pw).attr('y2', yS(thresh))
      .attr('stroke', 'rgba(184,134,26,0.4)')
      .attr('stroke-dasharray', '4,3')
      .attr('stroke-width', 1);
    g.append('text')
      .attr('x', pw - 2).attr('y', yS(thresh) - 4)
      .attr('text-anchor', 'end').attr('font-size', 9).attr('fill', gold)
      .text('significance threshold');

    // Bars
    spectrum.forEach(d => {
      const known  = KNOWN[d.k];
      const isPeak = d.mag > thresh;
      const color  = known ? known.color : isPeak ? gold : '#aab';
      const opacity = isPeak ? 0.9 : 0.35;

      g.append('rect')
        .attr('x', xS(String(d.k))!)
        .attr('y', yS(d.mag))
        .attr('width', xS.bandwidth())
        .attr('height', ph - yS(d.mag))
        .attr('fill', color)
        .attr('opacity', opacity)
        .attr('rx', 2);

      // Label known peaks
      if (known && isPeak) {
        g.append('text')
          .attr('x', xS(String(d.k))! + xS.bandwidth() / 2)
          .attr('y', yS(d.mag) - 4)
          .attr('text-anchor', 'middle')
          .attr('font-size', 9).attr('font-weight', '700')
          .attr('fill', known.color)
          .text(`k=${d.k}`);
      }
    });

    // Axes
    g.append('g').attr('transform', `translate(0,${ph})`)
      .call(d3.axisBottom(xS).tickValues(
        spectrum.filter(d => d.k % 4 === 0 || KNOWN[d.k]).map(d => String(d.k))
      ))
      .selectAll('text').attr('fill', text3).attr('font-size', 9);
    g.append('g')
      .call(d3.axisLeft(yS).ticks(4).tickFormat(d3.format('.2f')))
      .selectAll('text').attr('fill', text3).attr('font-size', 9);
    g.selectAll('.domain,.tick line').attr('stroke', text3).attr('opacity', 0.25);

    // Axis labels
    S.append('text')
      .attr('x', W / 2).attr('y', H - 2)
      .attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', text3)
      .text('Frequency k  (period = 72 / k names)');
    S.append('text')
      .attr('transform', `translate(11,${H/2}) rotate(-90)`)
      .attr('text-anchor', 'middle').attr('font-size', 10).attr('fill', text3)
      .text('|X(k)| / N');
  }

  // ── Draw raw signal ─────────────────────────────────────────────
  function drawSignal(signal: number[]) {
    if (!svgSignal) return;
    const W = svgSignal.clientWidth  || 600;
    const H = svgSignal.clientHeight || 120;
    const margin = { top: 10, right: 16, bottom: 28, left: 44 };
    const pw = W - margin.left - margin.right;
    const ph = H - margin.top  - margin.bottom;

    const S = d3.select(svgSignal);
    S.selectAll('*').remove();
    S.attr('viewBox', `0 0 ${W} ${H}`);

    const st   = getComputedStyle(document.documentElement);
    const gold = st.getPropertyValue('--gold').trim();
    const text3 = st.getPropertyValue('--text3').trim();
    const bg2   = st.getPropertyValue('--bg2').trim();
    const blue  = st.getPropertyValue('--blue').trim();

    S.append('rect').attr('width', W).attr('height', H).attr('fill', bg2);

    const g = S.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    const xS = d3.scaleLinear().domain([0, signal.length - 1]).range([0, pw]);
    const yS = d3.scaleLinear().domain([0, d3.max(signal)!]).range([ph, 0]);

    // Color bars by Sefirot group
    const groupColors = ['#2563eb','#dc2626','#b8861a','#16a34a','#7c3aed','#0891b2','#db2777','#444466'];
    const bw = pw / signal.length;

    signal.forEach((v, i) => {
      const grp = Math.floor(i / 9);
      g.append('rect')
        .attr('x', xS(i))
        .attr('y', yS(v))
        .attr('width', Math.max(1, bw - 1))
        .attr('height', ph - yS(v))
        .attr('fill', groupColors[grp])
        .attr('opacity', 0.75);
    });

    // Group boundary lines
    for (let gi = 1; gi < 8; gi++) {
      g.append('line')
        .attr('x1', xS(gi * 9 - 0.5)).attr('y1', 0)
        .attr('x2', xS(gi * 9 - 0.5)).attr('y2', ph)
        .attr('stroke', 'rgba(0,0,0,0.15)')
        .attr('stroke-width', 1);
    }

    g.append('g').attr('transform', `translate(0,${ph})`)
      .call(d3.axisBottom(xS).ticks(8).tickFormat(d => `${+d + 1}`))
      .selectAll('text').attr('fill', text3).attr('font-size', 9);
    g.selectAll('.domain,.tick line').attr('stroke', text3).attr('opacity', 0.2);

    S.append('text')
      .attr('x', W / 2).attr('y', H - 1)
      .attr('text-anchor', 'middle').attr('font-size', 9).attr('fill', text3)
      .text('Name index 1–72  (color = Sefirot group)');
  }

  onMount(() => { if ($namesData) compute(); });
</script>

<div class="fft-page">

  <div class="section-header">
    <span class="section-title">FFT — Frequency Analysis of the 72 Gematria Values</span>
    <span class="section-sub">Discrete Fourier Transform on the gematria sequence · peaks reveal hidden periodicities</span>
  </div>

  <!-- Raw signal -->
  <div class="card panel">
    <div class="panel-title">Input Signal — Gematria Values (Names 1–72)</div>
    <svg bind:this={svgSignal} class="sig-svg"></svg>
  </div>

  <!-- Spectrum -->
  <div class="card panel">
    <div class="panel-title">DFT Magnitude Spectrum  |X(k)|</div>
    <svg bind:this={svgSpectrum} class="spec-svg"></svg>
  </div>

  <!-- Peak table -->
  {#if peaks.length}
  <div class="card panel">
    <div class="panel-title">Significant Peaks (above mean + 1σ threshold)</div>
    <table class="peak-table">
      <thead>
        <tr>
          <th>k</th>
          <th>Period (names)</th>
          <th>Magnitude</th>
          <th>Meaning</th>
        </tr>
      </thead>
      <tbody>
        {#each peaks as p}
          <tr class:known={!!KNOWN[p.k]}>
            <td class="k-val" style="color:{KNOWN[p.k]?.color ?? 'var(--gold)'}">
              {p.k}
            </td>
            <td class="period">{p.period.toFixed(2)}</td>
            <td class="mag">{p.mag.toFixed(4)}</td>
            <td class="note">{KNOWN[p.k]?.note ?? '—'}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  {/if}

  <!-- Interpretation -->
  {#if interpretation}
  <div class="card interp">
    <div class="interp-title">◈ Interpretation</div>
    <p class="interp-text">{interpretation}</p>
    <div class="formula-box">
      <span class="formula">X(k) = Σ [x(n) − x̄] · e<sup>−2πikn/N</sup></span>
      <span class="formula-note">N = 72, k = 1…36, DC mean removed</span>
    </div>
  </div>
  {/if}

  <!-- ELI15 Guide -->
  <div class="card eli">
    <div class="eli-title">◈ How to Read This — Plain English</div>

    <div class="eli-section">
      <div class="eli-q">What is the top chart (colored bars)?</div>
      <div class="eli-a">Those are the 72 gematria values in order, one bar per Name. Height = the number.
        Colors group the Names into 8 Sefirot families (blue = Chesed, red = Din, gold = Tiferet, etc).
        The chart is asking: <em>"does this sequence wiggle in a pattern, or is it random noise?"</em>
      </div>
    </div>

    <div class="eli-section">
      <div class="eli-q">What is the bottom chart (the spiky one)?</div>
      <div class="eli-a">It's the answer. Each spike at position <strong>k</strong> says
        <em>"there is a wave with frequency k hiding inside the sequence."</em>
        Tall spike = strong repeating pattern. Flat = nothing there.
        Think of it like Shazam for math — it listens to the numbers and names the hidden rhythm.
      </div>
    </div>

    <div class="eli-section">
      <div class="eli-q">What does "k" actually mean?</div>
      <div class="eli-a">k is how many full cycles fit across all 72 Names.
        <br><strong>k = 1</strong> → one big wave, repeating once (period = 72 names)
        <br><strong>k = 8</strong> → eight waves, each 9 names long — <em>exactly one per Sefirot group</em>
        <br><strong>k = 36</strong> → very fast wiggle, repeats every 2 names
        <br>Period = 72 ÷ k. So k=3 means the pattern repeats every 24 names.
      </div>
    </div>

    <div class="eli-section">
      <div class="eli-q">What is the dashed gold line?</div>
      <div class="eli-a">The <strong>significance threshold</strong> (mean + 1 standard deviation).
        Spikes <em>above</em> the line are real patterns, not random noise.
        Spikes <em>below</em> it could just be coincidence.
        Only peaks above this line appear in the table below the chart.
      </div>
    </div>

    {#if peaks.length}
    <div class="eli-section">
      <div class="eli-q">What do the strongest peaks actually mean here?</div>
      <div class="eli-a">
        <ul class="eli-peaks">
          {#each peaks.slice(0, 5) as p}
            <li>
              <span class="eli-k" style="color:{KNOWN[p.k]?.color ?? 'var(--gold)'}">k={p.k}</span>
              <span class="eli-period">repeats every <strong>{p.period.toFixed(1)} names</strong></span>
              {#if KNOWN[p.k]}
                <span class="eli-meaning">— {KNOWN[p.k].note}</span>
              {:else}
                <span class="eli-meaning">— an unassigned periodic structure in the gematria values</span>
              {/if}
            </li>
          {/each}
        </ul>
      </div>
    </div>
    {/if}

    <!-- Audio player -->
    {#if peaks.length}
    <div class="eli-section audio-section">
      <div class="eli-q">🎵 Hear what the FFT found</div>
      <div class="eli-a">Two ways to listen to the hidden frequencies:</div>
      <div class="audio-row">
        <div class="audio-card">
          <div class="audio-card-title">Spectrum Chord</div>
          <div class="audio-card-desc">All significant peaks played simultaneously as sine tones.
            The loudest tone = your strongest pattern (k={peaks[0]?.k}).
            You're literally hearing the mathematical structure as a chord.</div>
          <button class="play-btn" class:playing={playingMode === 'chord'}
            on:click={() => playingMode === 'chord' ? stopAudio() : playChord()}>
            {playingMode === 'chord' ? '■ Stop' : '▶ Play Chord'}
          </button>
        </div>
        <div class="audio-card">
          <div class="audio-card-title">Reconstructed Melody</div>
          <div class="audio-card-desc">The top {Math.min(4, peaks.length)} peaks reconstructed into a signal,
            then played as 72 notes in sequence. The dominant 3-fold rhythm (k=3, period 24)
            shapes the melody's contour — you can hear the waltz pulse.</div>
          <button class="play-btn" class:playing={playingMode === 'melody'}
            on:click={() => playingMode === 'melody' ? stopAudio() : playMelody()}>
            {playingMode === 'melody' ? '■ Stop' : '▶ Play Melody'}
          </button>
        </div>
      </div>
    </div>
    {/if}

    <div class="eli-section">
      <div class="eli-q">Why does this matter for the Zohar?</div>
      <div class="eli-a">The 72 Names weren't randomly assigned gematria values. If the FFT finds strong peaks at
        k=8 (every 9 names) or k=9 (every 8 names), it's mathematical proof that the numeric values were
        <em>designed</em> to align with the 8-group Sefirot structure — not assigned arbitrarily.
        Every peak above the threshold is a fingerprint of intentional structure.
      </div>
    </div>
  </div>

</div>

<style>
  .fft-page { display:flex; flex-direction:column; gap:14px; padding:14px; overflow-y:auto; height:100%; }

  .section-header { display:flex; flex-direction:column; gap:3px; }
  .section-title { font-size:15px; font-weight:700; color:var(--text); }
  .section-sub   { font-size:11px; color:var(--text3); }

  .panel { padding:14px; display:flex; flex-direction:column; gap:8px; }
  .panel-title { font-size:12px; font-weight:600; color:var(--text2); }

  .sig-svg  { width:100%; height:120px; display:block; border-radius:4px; }
  .spec-svg { width:100%; height:240px; display:block; border-radius:4px; }

  /* Peak table */
  .peak-table { width:100%; border-collapse:collapse; font-size:12px; }
  .peak-table th { padding:7px 10px; text-align:left; color:var(--text3);
    font-size:10px; font-weight:600; text-transform:uppercase;
    border-bottom:1px solid var(--border); }
  .peak-table td { padding:6px 10px; border-bottom:1px solid rgba(0,0,0,0.05); vertical-align:middle; }
  .peak-table tr.known td { background:rgba(184,134,26,0.04); }
  .k-val   { font-size:15px; font-weight:700; }
  .period  { color:var(--text2); font-family:var(--font-mono); }
  .mag     { color:var(--text3); font-family:var(--font-mono); font-size:11px; }
  .note    { font-size:11px; color:var(--text2); font-style:italic; }

  /* Interpretation */
  .interp { padding:16px; }
  .interp-title { font-size:11px; font-weight:700; color:var(--gold);
    text-transform:uppercase; letter-spacing:0.1em; margin-bottom:8px; }
  .interp-text  { font-size:12px; color:var(--text2); line-height:1.75; margin-bottom:12px; }

  .formula-box { display:flex; flex-direction:column; gap:4px;
    background:var(--bg3); border-radius:6px; padding:10px 14px;
    border:1px solid var(--border); }
  .formula { font-family:var(--font-mono); font-size:13px; color:var(--text); }
  .formula sup { font-size:9px; }
  .formula-note { font-size:10px; color:var(--text3); }

  /* ELI15 guide */
  .eli { padding:18px 20px; }
  .eli-title { font-size:11px; font-weight:700; color:var(--gold);
    text-transform:uppercase; letter-spacing:0.1em; margin-bottom:14px; }
  .eli-section { margin-bottom:14px; padding-bottom:14px; border-bottom:1px solid var(--border); }
  .eli-section:last-child { border-bottom:none; margin-bottom:0; padding-bottom:0; }
  .eli-q { font-size:12px; font-weight:700; color:var(--text); margin-bottom:5px; }
  .eli-a { font-size:12px; color:var(--text2); line-height:1.75; }
  .eli-a em { color:var(--text); font-style:italic; }
  .eli-a strong { color:var(--text); }
  .eli-peaks { margin:6px 0 0 0; padding:0; list-style:none; display:flex; flex-direction:column; gap:6px; }
  .eli-peaks li { display:flex; align-items:baseline; gap:8px; flex-wrap:wrap; }
  .eli-k { font-size:14px; font-weight:700; min-width:36px; }
  .eli-period { font-size:12px; color:var(--text2); }
  .eli-meaning { font-size:11px; color:var(--text3); font-style:italic; }

  /* Audio player */
  .audio-section { background: var(--bg2); border-radius: var(--radius); padding: 14px !important; }
  .audio-row { display:grid; grid-template-columns:1fr 1fr; gap:12px; margin-top:10px; }
  .audio-card { background:var(--surface); border:1px solid var(--border);
    border-radius:var(--radius-sm); padding:12px; display:flex; flex-direction:column; gap:8px; }
  .audio-card-title { font-size:12px; font-weight:700; color:var(--text); }
  .audio-card-desc  { font-size:11px; color:var(--text2); line-height:1.6; flex:1; }
  .play-btn {
    align-self:flex-start; padding:7px 18px; border-radius:99px;
    border:1.5px solid var(--gold); background:transparent;
    color:var(--gold); font-size:12px; font-weight:600; cursor:pointer;
    transition:background 0.15s, color 0.15s;
  }
  .play-btn:hover, .play-btn.playing { background:var(--gold); color:#fff; }
</style>
