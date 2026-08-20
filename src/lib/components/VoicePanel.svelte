<script lang="ts">
  import { namesData, fibData } from '$lib/stores';

  const PHI = (1 + Math.sqrt(5)) / 2;

  // ── Human vowel formants (F1, F2, F3 in Hz) ────────────────────
  // These are the actual resonant frequencies of the human vocal tract
  // that distinguish vowel sounds. Gematria mod 5 → vowel.
  const VOWELS = [
    { symbol: 'א', ipa: '/a/', F1:  800, F2: 1200, F3: 2500 }, // open
    { symbol: 'ה', ipa: '/e/', F1:  600, F2: 2100, F3: 2700 }, // front-mid
    { symbol: 'י', ipa: '/i/', F1:  300, F2: 2300, F3: 3000 }, // high-front
    { symbol: 'ו', ipa: '/o/', F1:  500, F2:  700, F3: 2500 }, // back-mid
    { symbol: 'ע', ipa: '/u/', F1:  300, F2:  700, F3: 2200 }, // high-back
  ];

  // ── Audio context ───────────────────────────────────────────────
  let ctx: AudioContext | null = null;
  function getCtx() {
    if (!ctx) ctx = new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // ── Formant voice note ──────────────────────────────────────────
  // Simulates the human vocal tract:
  //   sawtooth (glottal pulse) → three bandpass filters (formants) → gain
  function formantNote(
    gem: number,
    startTime: number,
    duration: number,
    vol = 0.12,
  ) {
    const ac  = getCtx();
    const v   = VOWELS[gem % 5];
    const f0  = 108 + (gem % 55);           // fundamental 108–163 Hz (bass-tenor)

    const src = ac.createOscillator();
    src.type  = 'sawtooth';
    src.frequency.setValueAtTime(f0, startTime);

    // Slight pitch vibrato (±2 Hz)
    const lfo = ac.createOscillator();
    lfo.frequency.value = 5.5;
    const lfoGain = ac.createGain();
    lfoGain.gain.value = 2;
    lfo.connect(lfoGain);
    lfoGain.connect(src.frequency);

    // Three formant filters in parallel
    const out = ac.createGain();
    out.gain.setValueAtTime(0, startTime);
    out.gain.linearRampToValueAtTime(vol, startTime + 0.06);
    out.gain.setValueAtTime(vol, startTime + duration - 0.08);
    out.gain.linearRampToValueAtTime(0, startTime + duration);
    out.connect(ac.destination);

    [v.F1, v.F2, v.F3].forEach((freq, i) => {
      const f  = ac.createBiquadFilter();
      f.type   = 'bandpass';
      f.frequency.value = freq;
      f.Q.value = 10 + i * 3;
      src.connect(f);
      f.connect(out);
    });

    lfo.start(startTime); lfo.stop(startTime + duration + 0.1);
    src.start(startTime); src.stop(startTime + duration + 0.1);
  }

  // ── Sacred breath (filtered noise) ─────────────────────────────
  function breathNote(density: number, startTime: number, duration: number) {
    const ac   = getCtx();
    const size = ac.sampleRate * 0.5;
    const buf  = ac.createBuffer(1, size, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i++) data[i] = Math.random() * 2 - 1;

    const src  = ac.createBufferSource();
    src.buffer = buf;
    src.loop   = true;

    // Band-pass centred at Fibonacci-density-derived frequency
    const bp  = ac.createBiquadFilter();
    bp.type   = 'bandpass';
    bp.frequency.value = 300 + density * 1200;
    bp.Q.value = 4;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(0, startTime);
    gain.gain.linearRampToValueAtTime(0.06 * density, startTime + 0.1);
    gain.gain.setValueAtTime(0.06 * density, startTime + duration - 0.15);
    gain.gain.linearRampToValueAtTime(0, startTime + duration);
    gain.connect(ac.destination);

    src.connect(bp); bp.connect(gain);
    src.start(startTime); src.stop(startTime + duration + 0.2);
  }

  // ── State ───────────────────────────────────────────────────────
  let playing: 'none'|'chant'|'formant'|'breath' = 'none';
  let activeIdx  = -1;
  let tempo      = 80;
  let hebrewSupported = typeof window !== 'undefined' && !!window.speechSynthesis;
  let timeouts: ReturnType<typeof setTimeout>[] = [];

  $: beat = 60 / tempo;

  function stopAll() {
    timeouts.forEach(t => clearTimeout(t));
    timeouts = [];
    window.speechSynthesis?.cancel();
    playing = 'none';
    activeIdx = -1;
    ctx?.suspend();
  }

  // ── Mode 1: Hebrew cantor chant (SpeechSynthesis) ───────────────
  function playChant() {
    if (playing === 'chant') { stopAll(); return; }
    stopAll();
    playing = 'chant';
    const names = $namesData?.nameStats ?? [];
    let i = 0;

    function speakNext() {
      if (playing !== 'chant' || i >= names.length) {
        playing = 'none'; activeIdx = -1; return;
      }
      activeIdx = i;
      const utt   = new SpeechSynthesisUtterance(names[i].heb);
      utt.lang    = 'he-IL';
      utt.rate    = 0.75;
      utt.pitch   = 0.9;
      utt.volume  = 1;
      utt.onend   = () => {
        i++;
        const t = setTimeout(speakNext, beat * 300);
        timeouts.push(t);
      };
      window.speechSynthesis.speak(utt);
    }
    speakNext();
  }

  // ── Mode 2: Formant voice — gematria → vocal tract resonance ───
  function playFormant() {
    if (playing === 'formant') { stopAll(); return; }
    stopAll();
    playing = 'formant';
    const names = $namesData?.nameStats ?? [];
    const ac    = getCtx();
    const dur   = beat * 0.85;

    names.forEach((nm, i) => {
      const t = ac.currentTime + i * beat;
      formantNote(nm.gem, t, dur, 0.13);
      const to = setTimeout(() => { activeIdx = i; }, i * beat * 1000);
      timeouts.push(to);
    });

    const done = setTimeout(() => { playing = 'none'; activeIdx = -1; }, names.length * beat * 1000 + 500);
    timeouts.push(done);
  }

  // ── Mode 3: Sacred breath — Fibonacci density as breath rhythm ─
  function playBreath() {
    if (playing === 'breath') { stopAll(); return; }
    stopAll();
    playing = 'breath';
    const sections = $fibData?.sectionDensity ?? [];
    const maxDens  = Math.max(...sections.map(s => s.density));
    const ac       = getCtx();
    let cursor     = ac.currentTime + 0.1;

    sections.forEach((sec, i) => {
      const norm = sec.density / maxDens;
      const dur  = beat * (0.6 + norm * 1.4);       // longer breath = denser
      breathNote(norm, cursor, dur);

      // also a faint formant tone underneath
      const pseudoGem = Math.round(sec.density * 100) % 500;
      formantNote(pseudoGem, cursor, dur * 0.7, 0.05);

      const delay = (cursor - ac.currentTime) * 1000;
      const to = setTimeout(() => { activeIdx = i; }, delay);
      timeouts.push(to);

      cursor += dur * 0.6 + beat * 0.2;
    });

    const totalMs = (cursor - ac.currentTime) * 1000;
    const done = setTimeout(() => { playing = 'none'; activeIdx = -1; }, totalMs + 500);
    timeouts.push(done);
  }

  // ── Display helpers ─────────────────────────────────────────────
  $: nameList  = $namesData?.nameStats  ?? [];
  $: secList   = $fibData?.sectionDensity ?? [];
</script>

<div class="voice-page">

  <div class="section-header">
    <span class="section-title">Zohar Voice — Patterns as Human Sound</span>
    <span class="section-sub">Three modes · Hebrew speech synthesis · formant vocal tract · sacred breath</span>
  </div>

  <!-- ── Mode 1: Hebrew Cantor ── -->
  <div class="card mode" class:active={playing === 'chant'}>
    <div class="mode-header">
      <div class="mode-info">
        <span class="mode-title">Hebrew Cantor Chant</span>
        <span class="mode-desc">Browser reads each of the 72 Hebrew names aloud using native Hebrew speech synthesis — like a cantor chanting the Names.</span>
      </div>
      <button class="play-btn" class:playing={playing === 'chant'} on:click={playChant}
        disabled={!$namesData || !hebrewSupported}>
        {playing === 'chant' ? '⏹ Stop' : '▶ Chant'}
      </button>
    </div>
    {#if !hebrewSupported}
      <p class="warn">Hebrew SpeechSynthesis not available in this browser.</p>
    {/if}
    <div class="how">
      <span class="pill">SpeechSynthesis API · lang=he-IL</span>
      <span class="pill">rate 0.75 · meditative pace</span>
    </div>
    <div class="name-roll">
      {#each nameList as nm, i}
        <div class="name-chip" class:lit={playing === 'chant' && activeIdx === i}>
          <span class="chip-heb">{nm.heb}</span>
          <span class="chip-name">{nm.name}</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- ── Mode 2: Formant Voice ── -->
  <div class="card mode" class:active={playing === 'formant'}>
    <div class="mode-header">
      <div class="mode-info">
        <span class="mode-title">Gematria Formant Voice</span>
        <span class="mode-desc">Each name's gematria value determines a vowel sound via the actual resonant frequencies (F1, F2, F3) of the human vocal tract. The voice "speaks" 72 vowels.</span>
      </div>
      <button class="play-btn" class:playing={playing === 'formant'} on:click={playFormant}
        disabled={!$namesData}>
        {playing === 'formant' ? '⏹ Stop' : '▶ Speak'}
      </button>
    </div>
    <div class="how">
      <span class="pill">sawtooth → 3 bandpass filters</span>
      <span class="pill">gem mod 5 → vowel (a e i o u)</span>
      <span class="pill">fundamental 108–163 Hz</span>
      <span class="pill">vibrato 5.5 Hz</span>
    </div>
    <!-- Vowel key -->
    <div class="vowel-key">
      {#each VOWELS as v, i}
        <div class="vowel-card">
          <span class="heb v-letter">{v.symbol}</span>
          <span class="v-ipa">{v.ipa}</span>
          <span class="v-f">F1 {v.F1} Hz</span>
          <span class="v-f">F2 {v.F2} Hz</span>
          <span class="v-f">F3 {v.F3} Hz</span>
        </div>
      {/each}
    </div>
    <!-- Active name display -->
    {#if playing === 'formant' && activeIdx >= 0 && nameList[activeIdx]}
      <div class="active-name">
        <span class="heb an-heb">{nameList[activeIdx].heb}</span>
        <span class="an-label">{nameList[activeIdx].name} · gem {nameList[activeIdx].gem} → {VOWELS[nameList[activeIdx].gem % 5].ipa}</span>
      </div>
    {/if}
  </div>

  <!-- ── Mode 3: Sacred Breath ── -->
  <div class="card mode" class:active={playing === 'breath'}>
    <div class="mode-header">
      <div class="mode-info">
        <span class="mode-title">Sacred Breath</span>
        <span class="mode-desc">Each parasha's Fibonacci density becomes a breath — filtered noise shaped like an exhalation, duration and pitch driven by the density score. The Zohar breathes.</span>
      </div>
      <button class="play-btn" class:playing={playing === 'breath'} on:click={playBreath}
        disabled={!$fibData}>
        {playing === 'breath' ? '⏹ Stop' : '▶ Breathe'}
      </button>
    </div>
    <div class="how">
      <span class="pill">white noise → bandpass filter</span>
      <span class="pill">density → breath pitch &amp; duration</span>
      <span class="pill">formant undertone layered below</span>
    </div>
    <div class="sec-roll">
      {#each secList as sec, i}
        <div class="sec-chip" class:lit={playing === 'breath' && activeIdx === i}
          style="opacity:{0.3 + 0.7 * (sec.density / Math.max(...secList.map(s=>s.density)))}">
          <span class="sec-heb heb">{sec.section}</span>
          <span class="sec-dens">{sec.density.toFixed(1)}</span>
        </div>
      {/each}
    </div>
  </div>

  <!-- ── Tempo ── -->
  <div class="card controls">
    <label class="ctrl-label">Tempo: {tempo} BPM</label>
    <input type="range" min="30" max="180" bind:value={tempo} class="slider" />
    <span class="ctrl-note">Lower = slower, more meditative</span>
  </div>

</div>

<style>
  .voice-page { display:flex; flex-direction:column; gap:14px; padding:14px; overflow-y:auto; height:100%; }

  .section-header { display:flex; flex-direction:column; gap:3px; }
  .section-title { font-size:15px; font-weight:700; color:var(--text); }
  .section-sub   { font-size:11px; color:var(--text3); }

  .mode { padding:14px; display:flex; flex-direction:column; gap:10px;
    transition: border-color 0.2s, box-shadow 0.2s; }
  .mode.active { border-color:var(--gold); box-shadow:0 0 0 2px rgba(184,134,26,0.15); }

  .mode-header { display:flex; align-items:flex-start; justify-content:space-between; gap:12px; }
  .mode-info   { display:flex; flex-direction:column; gap:3px; }
  .mode-title  { font-size:13px; font-weight:600; color:var(--text); }
  .mode-desc   { font-size:11px; color:var(--text2); max-width:480px; line-height:1.5; }

  .play-btn {
    flex-shrink:0; padding:8px 20px; border-radius:99px;
    border:1.5px solid var(--gold); background:transparent;
    color:var(--gold); font-size:12px; font-weight:600; cursor:pointer;
    transition: background 0.15s, color 0.15s; white-space:nowrap;
  }
  .play-btn:hover   { background:var(--gold); color:#fff; }
  .play-btn.playing { background:var(--gold); color:#fff; }
  .play-btn:disabled { opacity:0.4; cursor:default; }

  .warn { font-size:11px; color:var(--red); }

  .how { display:flex; flex-wrap:wrap; gap:6px; }
  .pill { font-size:10px; padding:2px 8px; border-radius:99px;
    background:var(--bg3); color:var(--text3); border:1px solid var(--border); }

  /* Name roll */
  .name-roll { display:flex; flex-wrap:wrap; gap:5px; max-height:100px; overflow-y:auto; }
  .name-chip { display:flex; flex-direction:column; align-items:center;
    padding:4px 6px; border-radius:6px; border:1px solid var(--border);
    background:var(--bg2); min-width:56px; font-size:9px; color:var(--text3);
    transition:background 0.1s, border-color 0.1s; }
  .name-chip.lit { background:rgba(184,134,26,0.15); border-color:var(--gold); }
  .chip-heb  { font-family:var(--font-heb); font-size:14px; color:var(--text); }
  .chip-name { font-size:8px; color:var(--text3); }

  /* Vowel key */
  .vowel-key { display:flex; gap:8px; flex-wrap:wrap; }
  .vowel-card { display:flex; flex-direction:column; align-items:center; gap:2px;
    padding:8px 10px; border-radius:7px; border:1px solid var(--border);
    background:var(--bg2); min-width:64px; }
  .v-letter { font-size:22px; color:var(--text); }
  .v-ipa    { font-size:11px; font-weight:600; color:var(--gold); }
  .v-f      { font-size:9px; color:var(--text3); }

  /* Active name */
  .active-name { display:flex; align-items:center; gap:12px;
    padding:8px 12px; border-radius:7px; background:rgba(184,134,26,0.08);
    border:1px solid var(--gold); }
  .an-heb   { font-family:var(--font-heb); font-size:26px; color:var(--text); }
  .an-label { font-size:11px; color:var(--text2); }

  /* Section roll */
  .sec-roll { display:flex; flex-wrap:wrap; gap:5px; max-height:90px; overflow-y:auto; }
  .sec-chip { display:flex; flex-direction:column; align-items:center;
    padding:3px 6px; border-radius:5px; border:1px solid var(--border);
    background:var(--bg2); font-size:9px; color:var(--text3);
    transition:background 0.1s, border-color 0.1s; }
  .sec-chip.lit { background:rgba(184,134,26,0.15); border-color:var(--gold); }
  .sec-heb  { font-size:11px; color:var(--text); }
  .sec-dens { color:var(--gold); font-weight:600; font-size:9px; }

  /* Controls */
  .controls { padding:12px 16px; display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
  .ctrl-label { font-size:12px; font-weight:600; color:var(--text2); white-space:nowrap; min-width:110px; }
  .slider { flex:1; min-width:120px; accent-color:var(--gold); cursor:pointer; }
  .ctrl-note { font-size:10px; color:var(--text3); }
</style>
