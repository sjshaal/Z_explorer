<script lang="ts">
  import { namesData, fibData, seqData } from '$lib/stores';

  // ── Tuning: just-intonation pentatonic rooted at 432 Hz ─────────
  // 432 Hz is often called "sacred tuning" vs standard 440 Hz
  const ROOT = 432;
  const PENTA = [1, 9/8, 5/4, 3/2, 5/3]; // C D E G A ratios
  const OCTAVES = [0.5, 1, 2, 4];

  function gemToFreq(gem: number): number {
    const octIdx = Math.min(3, Math.floor(gem / 100));
    const noteIdx = gem % 5;
    return ROOT * OCTAVES[octIdx] * PENTA[noteIdx];
  }

  // ── Golden-ratio frequency: each step × φ ───────────────────────
  const PHI = (1 + Math.sqrt(5)) / 2;
  function fibToFreq(val: number): number {
    // Map Fibonacci values logarithmically into audible range 120–960 Hz
    const lo = Math.log(120), hi = Math.log(960);
    const normalised = (Math.log(Math.max(1, val)) % (hi - lo) + (hi - lo)) % (hi - lo);
    return Math.exp(lo + normalised);
  }

  // ── Web Audio context (created on first play) ────────────────────
  let ctx: AudioContext | null = null;
  function getCtx() {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function playNote(freq: number, startTime: number, duration: number, vol = 0.18, wave: OscillatorType = 'sine') {
    const ac = getCtx();
    const osc  = ac.createOscillator();
    const gain = ac.createGain();
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);
    // Soft attack / release envelope
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(vol, startTime + 0.04);
    gain.gain.setValueAtTime(vol, startTime + duration - 0.06);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  // ── State ────────────────────────────────────────────────────────
  let playing: 'none'|'names'|'fibonacci'|'yhvh' = 'none';
  let tempo = 120; // BPM
  let activeNoteIdx = -1;
  let scheduledTimeouts: ReturnType<typeof setTimeout>[] = [];

  $: beat = 60 / tempo; // seconds per beat

  function stopAll() {
    scheduledTimeouts.forEach(t => clearTimeout(t));
    scheduledTimeouts = [];
    playing = 'none';
    activeNoteIdx = -1;
    if (ctx) ctx.suspend();
  }

  // ── 1. Play 72 Names Melody ──────────────────────────────────────
  function playNames() {
    if (playing === 'names') { stopAll(); return; }
    stopAll();
    playing = 'names';
    const names = $namesData?.nameStats ?? [];
    const ac = getCtx();
    const noteDur = beat * 0.9;

    names.forEach((nm, i) => {
      const startTime = ac.currentTime + i * beat;
      playNote(gemToFreq(nm.gem), startTime, noteDur, 0.15);

      const t = setTimeout(() => { activeNoteIdx = i; }, i * beat * 1000);
      scheduledTimeouts.push(t);
    });

    const done = setTimeout(() => { playing = 'none'; activeNoteIdx = -1; }, names.length * beat * 1000 + 500);
    scheduledTimeouts.push(done);
  }

  // ── 2. Play Fibonacci Rhythm ─────────────────────────────────────
  // Use the actual Fibonacci run values from the top runs as notes + rhythm
  function playFibonacci() {
    if (playing === 'fibonacci') { stopAll(); return; }
    stopAll();
    playing = 'fibonacci';

    const runs = $fibData?.topRuns ?? [];
    const ac = getCtx();
    let cursor = ac.currentTime;

    const notes: { freq: number; dur: number; idx: number }[] = [];
    runs.slice(0, 20).forEach((run, ri) => {
      run.values.forEach((v, vi) => {
        const freq = fibToFreq(v);
        // Inter-note gap proportional to φ: each step is prev × φ
        const gap = beat * 0.3 * Math.pow(PHI, -(vi % 5));
        notes.push({ freq, dur: gap * 0.85, idx: ri });
        cursor += gap;
      });
      cursor += beat * 0.5; // pause between runs
    });

    // Re-schedule with correct times
    let t2 = ac.currentTime;
    runs.slice(0, 20).forEach((run, ri) => {
      run.values.forEach((v, vi) => {
        const freq = fibToFreq(v);
        const gap = beat * 0.3 * Math.pow(PHI, -(vi % 5));
        playNote(freq, t2, gap * 0.85, 0.18, 'triangle');

        const delay = (t2 - ac.currentTime) * 1000;
        const to = setTimeout(() => { activeNoteIdx = ri; }, Math.max(0, delay));
        scheduledTimeouts.push(to);
        t2 += gap;
      });
      t2 += beat * 0.5;
    });

    const totalMs = (t2 - ac.currentTime) * 1000;
    const done = setTimeout(() => { playing = 'none'; activeNoteIdx = -1; }, totalMs + 500);
    scheduledTimeouts.push(done);
  }

  // ── 3. Play YHVH Chord Drone ─────────────────────────────────────
  // י=10, ה=5, ו=6, ה=5 → four simultaneous tones, just-intonation ratios
  function playYHVH() {
    if (playing === 'yhvh') { stopAll(); return; }
    stopAll();
    playing = 'yhvh';

    const ac = getCtx();
    // Map letter values to harmonic series above ROOT
    // Y(10): ROOT × 10/8 = major third above octave
    // H(5):  ROOT × 5/4  = pure major third
    // V(6):  ROOT × 3/2  = perfect fifth
    // H(5):  ROOT × 5/4 × 2 = major third up octave
    const letterFreqs = [
      ROOT * (10/8),   // י Yod
      ROOT * (5/4),    // ה He
      ROOT * (3/2),    // ו Vav
      ROOT * (5/2),    // ה He (upper octave)
    ];

    const droneDur = 12; // 12 seconds
    letterFreqs.forEach((freq, i) => {
      // Stagger entry for each letter
      playNote(freq, ac.currentTime + i * 0.6, droneDur - i * 0.6, 0.1, 'sine');
    });

    // Also play ROOT as bass
    playNote(ROOT / 2, ac.currentTime, droneDur, 0.12, 'sine');

    // Slow golden-ratio arpeggio over the drone
    for (let k = 0; k < 20; k++) {
      const arpFreq = ROOT * Math.pow(PHI, (k % 7) - 3);
      playNote(arpFreq, ac.currentTime + 2 + k * (beat * PHI * 0.5), beat * 0.4, 0.05, 'sine');
    }

    const done = setTimeout(() => { playing = 'none'; }, droneDur * 1000 + 500);
    scheduledTimeouts.push(done);
  }

  // Derived display data
  $: nameNotes = ($namesData?.nameStats ?? []).map(n => ({
    name: n.name,
    heb:  n.heb,
    gem:  n.gem,
    freq: gemToFreq(n.gem).toFixed(1),
    note: noteLabel(n.gem),
    active: false,
  }));

  function noteLabel(gem: number): string {
    const names = ['C','D','E','G','A'];
    const octave = Math.min(3, Math.floor(gem / 100)) + 3;
    return names[gem % 5] + octave;
  }
</script>

<div class="music-page">

  <div class="section-header">
    <span class="section-title">Zohar Sonification — Patterns as Sound</span>
    <span class="section-sub">Web Audio · Just intonation · Root 432 Hz · φ-based rhythm</span>
  </div>

  <!-- ── Instrument 1: 72 Names Melody ── -->
  <div class="card instrument" class:active={playing === 'names'}>
    <div class="inst-header">
      <div class="inst-info">
        <span class="inst-title">72 Names Melody</span>
        <span class="inst-desc">Each name's gematria value → a note in the pentatonic scale. 72 sequential tones.</span>
      </div>
      <button class="play-btn" class:playing={playing === 'names'} on:click={playNames}
        disabled={!$namesData}>
        {playing === 'names' ? '⏹ Stop' : '▶ Play'}
      </button>
    </div>
    <div class="how">
      <span class="pill">gem mod 5 → note (C D E G A)</span>
      <span class="pill">gem / 100 → octave</span>
      <span class="pill">root = 432 Hz just intonation</span>
    </div>
    <!-- Scrolling name roll -->
    <div class="name-roll">
      {#each nameNotes as nn, i}
        <div class="name-chip" class:lit={playing === 'names' && activeNoteIdx === i}>
          <span class="chip-heb">{nn.heb}</span>
          <span class="chip-note">{nn.note}</span>
          <span class="chip-hz">{nn.freq} Hz</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- ── Instrument 2: Fibonacci Rhythm ── -->
  <div class="card instrument" class:active={playing === 'fibonacci'}>
    <div class="inst-header">
      <div class="inst-info">
        <span class="inst-title">Fibonacci Rhythm</span>
        <span class="inst-desc">Top Fibonacci runs from the corpus. Each value → pitch + φ-scaled inter-note gap.</span>
      </div>
      <button class="play-btn" class:playing={playing === 'fibonacci'} on:click={playFibonacci}
        disabled={!$fibData}>
        {playing === 'fibonacci' ? '⏹ Stop' : '▶ Play'}
      </button>
    </div>
    <div class="how">
      <span class="pill">value → log-mapped Hz (120–960)</span>
      <span class="pill">gap between notes = beat × φ⁻ⁿ</span>
      <span class="pill">waveform: triangle</span>
    </div>
    {#if $fibData}
      <div class="fib-runs">
        {#each ($fibData.topRuns ?? []).slice(0, 8) as run, i}
          <div class="run-row" class:lit={playing === 'fibonacci' && activeNoteIdx === i}>
            <span class="run-ref">{run.ref}</span>
            <span class="run-vals">{run.values.join(' · ')}</span>
          </div>
        {/each}
      </div>
    {/if}
  </div>

  <!-- ── Instrument 3: YHVH Drone ── -->
  <div class="card instrument" class:active={playing === 'yhvh'}>
    <div class="inst-header">
      <div class="inst-info">
        <span class="inst-title">יהוה — YHVH Harmonic Drone</span>
        <span class="inst-desc">Four simultaneous tones from the letter values י(10) ה(5) ו(6) ה(5), layered with a φ arpeggio.</span>
      </div>
      <button class="play-btn" class:playing={playing === 'yhvh'} on:click={playYHVH}>
        {playing === 'yhvh' ? '⏹ Stop' : '▶ Play'}
      </button>
    </div>
    <div class="how">
      <span class="pill">י → 432 × 10/8 Hz</span>
      <span class="pill">ה → 432 × 5/4 Hz</span>
      <span class="pill">ו → 432 × 3/2 Hz</span>
      <span class="pill">ה → 432 × 5/2 Hz</span>
      <span class="pill">arpeggio interval = φ</span>
    </div>
    <div class="yhvh-display">
      {#each [['י','Yod','10','432 × 10/8 = 540 Hz'],['ה','He','5','432 × 5/4 = 540 Hz'],['ו','Vav','6','432 × 3/2 = 648 Hz'],['ה','He','5','432 × 5/2 = 1080 Hz']] as [heb, name, val, hz]}
        <div class="yhvh-letter" class:lit={playing === 'yhvh'}>
          <span class="heb letter-big">{heb}</span>
          <span class="letter-name">{name} = {val}</span>
          <span class="letter-hz">{hz}</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- ── Tempo control ── -->
  <div class="card controls">
    <label class="ctrl-label">Tempo: {tempo} BPM</label>
    <input type="range" min="40" max="240" bind:value={tempo} class="slider" />
    <span class="ctrl-note">Adjust before playing · φ ≈ {(60 / tempo * PHI).toFixed(3)}s between φ-spaced notes</span>
  </div>

</div>

<style>
  .music-page { display:flex; flex-direction:column; gap:14px; padding:14px; overflow-y:auto; height:100%; }

  .section-header { display:flex; flex-direction:column; gap:3px; }
  .section-title { font-size:15px; font-weight:700; color:var(--text); }
  .section-sub   { font-size:11px; color:var(--text3); }

  .instrument { padding:14px; display:flex; flex-direction:column; gap:10px;
    transition: border-color 0.2s, box-shadow 0.2s; }
  .instrument.active { border-color: var(--gold); box-shadow: 0 0 0 2px rgba(184,134,26,0.15); }

  .inst-header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
  .inst-info   { display:flex; flex-direction:column; gap:3px; }
  .inst-title  { font-size:13px; font-weight:600; color:var(--text); }
  .inst-desc   { font-size:11px; color:var(--text2); max-width:480px; }

  .play-btn {
    flex-shrink:0; padding:8px 20px; border-radius:99px;
    border: 1.5px solid var(--gold); background:transparent;
    color:var(--gold); font-size:12px; font-weight:600; cursor:pointer;
    transition: background 0.15s, color 0.15s;
    white-space: nowrap;
  }
  .play-btn:hover   { background:var(--gold); color:#fff; }
  .play-btn.playing { background:var(--gold); color:#fff; }
  .play-btn:disabled { opacity:0.4; cursor:default; }

  .how { display:flex; flex-wrap:wrap; gap:6px; }
  .pill {
    font-size:10px; padding:2px 8px; border-radius:99px;
    background:var(--bg3); color:var(--text3);
    border:1px solid var(--border);
  }

  /* Name roll */
  .name-roll {
    display:flex; flex-wrap:wrap; gap:5px;
    max-height:120px; overflow-y:auto;
  }
  .name-chip {
    display:flex; flex-direction:column; align-items:center;
    padding:4px 6px; border-radius:6px; border:1px solid var(--border);
    background:var(--bg2); min-width:52px; font-size:9px; color:var(--text3);
    transition: background 0.1s, border-color 0.1s;
  }
  .name-chip.lit { background:rgba(184,134,26,0.15); border-color:var(--gold); color:var(--text); }
  .chip-heb  { font-family:var(--font-heb); font-size:13px; color:var(--text); }
  .chip-note { font-weight:600; color:var(--gold); font-size:10px; }
  .chip-hz   { color:var(--text3); font-size:8px; }

  /* Fib runs */
  .fib-runs { display:flex; flex-direction:column; gap:4px; }
  .run-row {
    display:flex; align-items:center; gap:10px; padding:5px 8px;
    border-radius:5px; background:var(--bg2); font-size:11px;
    transition: background 0.1s;
  }
  .run-row.lit { background:rgba(184,134,26,0.12); }
  .run-ref  { color:var(--text3); font-family:var(--font-mono); font-size:10px; min-width:160px; }
  .run-vals { color:var(--gold); font-weight:600; letter-spacing:0.04em; }

  /* YHVH display */
  .yhvh-display { display:flex; gap:12px; flex-wrap:wrap; }
  .yhvh-letter {
    display:flex; flex-direction:column; align-items:center; gap:4px;
    padding:10px 14px; border-radius:8px;
    background:var(--bg2); border:1px solid var(--border);
    transition: background 0.15s, border-color 0.15s;
  }
  .yhvh-letter.lit { background:rgba(184,134,26,0.12); border-color:var(--gold); }
  .letter-big  { font-size:28px; color:var(--text); }
  .letter-name { font-size:10px; color:var(--text2); font-weight:600; }
  .letter-hz   { font-size:9px; color:var(--text3); }

  /* Controls */
  .controls { padding:12px 16px; display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
  .ctrl-label { font-size:12px; font-weight:600; color:var(--text2); white-space:nowrap; min-width:110px; }
  .slider { flex:1; min-width:120px; accent-color:var(--gold); cursor:pointer; }
  .ctrl-note { font-size:10px; color:var(--text3); }
</style>
