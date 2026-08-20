<script lang="ts">
  import { namesData, fibData, seqData } from '$lib/stores';

  const PHI = (1 + Math.sqrt(5)) / 2;

  // ── Sefirot group → culinary category ─────────────────────────
  // Historical Levantine pantry — ingredients authentic to 13th-c Spain/Provence
  const GROUP_PANTRY = [
    { group: 'Chesed',  en: 'Mercy',      category: 'Liquids',          color: '#2563eb',
      items: ['pure olive oil','raw honey','pomegranate wine','rose water','spring water'] },
    { group: 'Din',     en: 'Judgment',   category: 'Spices & Heat',    color: '#dc2626',
      items: ['black pepper','cinnamon','ground ginger','cardamom','cloves'] },
    { group: 'Tiferet', en: 'Beauty',     category: 'Aromatic Herbs',   color: '#b8861a',
      items: ['fresh mint','hyssop','thyme','sage','rosemary'] },
    { group: 'Netzach', en: 'Eternity',   category: 'Grains & Seeds',   color: '#16a34a',
      items: ['wheat flour','barley','sesame seeds','carob powder','ground lentil'] },
    { group: 'Hod',     en: 'Splendor',   category: 'Florals & Colour', color: '#7c3aed',
      items: ['saffron threads','sumac','za\'atar','dried rose petals','mastic'] },
    { group: 'Yesod',   en: 'Foundation', category: 'Base Elements',    color: '#0891b2',
      items: ['sea salt','egg','ground almond','pure butter','white vinegar'] },
    { group: 'Malkhut', en: 'Kingdom',    category: 'Fruits & Sweetness', color: '#db2777',
      items: ['dates','dried figs','pomegranate seeds','quince','raisins'] },
    { group: 'Ein Sof', en: 'Infinite',   category: 'The Transcendent',  color: '#334466',
      items: ['fleur de sel','pure spring water','white light (intention)','silence','breath'] },
  ];

  // ── Convert gematria value → culinary quantity ─────────────────
  function gemToQty(gem: number): string {
    if (gem <= 9)  return `${gem} drop${gem > 1 ? 's' : ''}`;
    if (gem <= 26) return `${gem}g`;
    if (gem <= 72) return `${(gem / 10).toFixed(1)} tbsp`;
    if (gem <= 216) return `${(gem / 48).toFixed(1)} cups`;
    if (gem <= 496) return `${(gem / 100).toFixed(0)} handfuls`;
    return `${(gem / 432).toFixed(2)} × 432g`;
  }

  // ── Fibonacci sequence as cooking timings ──────────────────────
  const FIB_STEPS = [1,2,3,5,8,13,21,34];

  // ── Derive recipe from live data ───────────────────────────────
  $: recipe = buildRecipe($namesData, $fibData, $seqData);

  function buildRecipe(nd: any, fd: any, sd: any) {
    if (!nd) return null;

    // Title: top parasha × most-present name
    const topName    = [...nd.nameStats].sort((a,b) => b.total - a.total)[0];
    const topParasha = Object.entries(topName.byParasha as Record<string,number>)
      .sort(([,a],[,b]) => b - a)[0]?.[0] ?? 'הקדמה';

    // 8 primary ingredients: top name per Sefirot group
    const primaries = GROUP_PANTRY.map((gp, gi) => {
      const groupNames = nd.nameStats
        .filter((n: any) => Math.floor((n.n - 1) / 9) === gi)
        .sort((a: any, b: any) => b.total - a.total);
      const lead = groupNames[0];
      if (!lead) return null;
      const pantryItem = gp.items[lead.n % gp.items.length];
      return {
        group:    gp.group,
        color:    gp.color,
        category: gp.category,
        heb:      lead.heb,
        name:     lead.name,
        meaning:  lead.meaning,
        gem:      lead.gem,
        qty:      gemToQty(lead.gem),
        item:     pantryItem,
      };
    }).filter(Boolean);

    // Supporting cast: next 2 names from each group, lighter quantities
    const supports: any[] = [];
    GROUP_PANTRY.forEach((gp, gi) => {
      const groupNames = nd.nameStats
        .filter((n: any) => Math.floor((n.n - 1) / 9) === gi)
        .sort((a: any, b: any) => b.total - a.total)
        .slice(1, 3);
      groupNames.forEach((nm: any, si: number) => {
        supports.push({
          color:    gp.color,
          heb:      nm.heb,
          name:     nm.name,
          gem:      nm.gem,
          qty:      `a pinch of ${gp.items[(nm.n + 1) % gp.items.length]}`,
          note:     `(gem ${nm.gem})`,
        });
      });
    });

    // Method: Fibonacci-timed steps using corpus themes
    const enriched   = fd?.enrichedTerms?.slice(0, 8) ?? [];
    const topDense   = fd?.sectionDensity?.sort((a:any,b:any) => b.density - a.density)[0];
    const equations  = sd?.sacredEquations ?? {};

    const steps = [
      { time: FIB_STEPS[0], text: `In a vessel of pure intention, combine the ${primaries[0]?.item} (${primaries[0]?.qty}) with the ${primaries[5]?.item} (${primaries[5]?.qty}). Stir gently — this is the foundation.` },
      { time: FIB_STEPS[1], text: `Add the ${primaries[1]?.item} (${primaries[1]?.qty}) to bring discernment. The corpus confirms: where ${enriched[0]?.term ?? 'truth'} appears ${enriched[0]?.enrichment?.toFixed(2) ?? '2.32'}× near Fibonacci runs, so too this spice intensifies the whole.` },
      { time: FIB_STEPS[2], text: `Fold in the ${primaries[2]?.item} (${primaries[2]?.qty}) for beauty (Tiferet). Breathe. Let the aromatic settle for ${FIB_STEPS[2]} minutes — a triangular rest.` },
      { time: FIB_STEPS[3], text: `Introduce the ${primaries[3]?.item} and ${primaries[4]?.item} together. Fibonacci pairs: never one without the other. The parasha ${topDense?.section ?? 'הקדמה'} holds the highest density (${topDense?.density?.toFixed(1) ?? '82'} runs/10k words) — cook at this intensity.` },
      { time: FIB_STEPS[4], text: `Add the ${primaries[6]?.item} (${primaries[6]?.qty}) — Malkhut, the Kingdom, always the last to receive. Sweeten the whole. Fold slowly, ${FIB_STEPS[4]} times, one fold per Sefirot above.` },
      { time: FIB_STEPS[5], text: `Season with the ${primaries[7]?.item}. The transcendent element has no quantity — it is added by presence alone. YHVH = ${(equations.oneAndLove?.sum ?? 26)} — the critical measure.` },
      { time: FIB_STEPS[6], text: `Allow to rest for ${FIB_STEPS[6]} minutes. The golden ratio of rest to action is φ = ${PHI.toFixed(5)}. Do not rush this stage.` },
      { time: FIB_STEPS[7], text: `Serve at a temperature of ${FIB_STEPS[7]}°C above body heat, in a vessel that can hold 72 portions — one for each Name.` },
    ];

    // Chef's notes from sacred equations
    const notes = [
      equations.oneAndLove   && `אחד + אהבה = ${equations.oneAndLove.sum}: One and Love sum to the Name. Both ingredients are required.`,
      equations.genesisVerse && `The total of all ingredients resonates at T(73) = ${equations.genesisVerse.total} — the sum of the first verse of Genesis.`,
      equations.malkhutPerfect && `${equations.malkhutPerfect.malkhut} is a perfect number. The Kingdom ingredient can never be measured in excess.`,
      `2,376 Fibonacci moments were found in the source text. Each is a natural recipe — a growth pattern encoded in language.`,
    ].filter(Boolean);

    const serves = Math.round(topName.total / 1000);

    return { title: `A Cordial of the 72 Names`, subtitle: `From the Zohar · ${topParasha} · Vilna Edition`, topName, topParasha, primaries, supports, steps, notes, serves };
  }

  // ── Print ──────────────────────────────────────────────────────
  function printRecipe() {
    window.print();
  }
</script>

<div class="recipe-page">

{#if recipe}
  <div class="recipe-card" id="recipe-card">

    <!-- Header -->
    <div class="rcard-header">
      <div class="rcard-ornament">✦ ✦ ✦</div>
      <h1 class="rcard-title">{recipe.title}</h1>
      <p class="rcard-subtitle">{recipe.subtitle}</p>
      <div class="rcard-meta">
        <span>Serves {recipe.serves} souls</span>
        <span>·</span>
        <span>Preparation: {FIB_STEPS.reduce((a,b)=>a+b,0)} minutes</span>
        <span>·</span>
        <span>72 Divine Names</span>
      </div>
      <div class="rcard-ornament">— ◈ —</div>
    </div>

    <!-- Two-column layout: ingredients + method -->
    <div class="rcard-body">

      <!-- Ingredients -->
      <div class="rcard-ingredients">
        <h2 class="rcard-section-title">Ingredients</h2>

        {#each recipe.primaries as ing}
          {#if ing}
          <div class="ing-row primary">
            <div class="ing-left">
              <span class="ing-qty">{ing.qty}</span>
              <span class="ing-item">{ing.item}</span>
            </div>
            <div class="ing-right">
              <span class="heb ing-heb" style="color:{ing.color}">{ing.heb}</span>
              <span class="ing-group" style="color:{ing.color}">{ing.group}</span>
            </div>
            <div class="ing-note">"{ing.meaning}"</div>
          </div>
          {/if}
        {/each}

        <div class="ing-divider">— supporting —</div>

        {#each recipe.supports.slice(0, 8) as sup}
          <div class="ing-row support">
            <span class="heb ing-heb-small" style="color:{sup.color}">{sup.heb}</span>
            <span class="ing-item-small">{sup.qty} {sup.note}</span>
          </div>
        {/each}
      </div>

      <!-- Method -->
      <div class="rcard-method">
        <h2 class="rcard-section-title">Method</h2>
        {#each recipe.steps as step, i}
          <div class="step-row">
            <div class="step-num">
              <span class="fib-num">{step.time}</span>
              <span class="fib-label">min</span>
            </div>
            <p class="step-text">{step.text}</p>
          </div>
        {/each}
      </div>

    </div>

    <!-- Chef's notes -->
    <div class="rcard-notes">
      <h3 class="notes-title">◈ Sacred Notes from the Corpus</h3>
      {#each recipe.notes as note}
        <p class="note-line">◆ {note}</p>
      {/each}
    </div>

    <div class="rcard-footer">
      <div class="rcard-ornament">✦ ✦ ✦</div>
      <p class="footer-text">Generated from the Vilna Edition Zohar · {recipe.topName.total.toLocaleString()} corpus hits · φ = {PHI.toFixed(8)}</p>
    </div>

  </div>

  <div class="action-bar">
    <button class="print-btn" on:click={printRecipe}>🖨 Print Recipe</button>
  </div>

{:else}
  <div class="loading-msg">Loading recipe from corpus…</div>
{/if}

</div>

<style>
  .recipe-page { display:flex; flex-direction:column; gap:0; padding:16px; overflow-y:auto; height:100%; }

  .recipe-card {
    background: var(--surface);
    border: 1px solid var(--border);
    border-radius: var(--radius);
    padding: 32px 36px;
    max-width: 900px;
    margin: 0 auto;
    font-family: var(--font-sans);
  }

  /* Header */
  .rcard-header { text-align:center; margin-bottom:24px; }
  .rcard-ornament { color:var(--gold); letter-spacing:0.3em; font-size:12px; margin:6px 0; }
  .rcard-title { font-size:24px; font-weight:700; color:var(--text); margin:8px 0 4px; letter-spacing:0.02em; }
  .rcard-subtitle { font-size:13px; color:var(--text3); margin:0 0 8px; }
  .rcard-meta { display:flex; justify-content:center; gap:10px; font-size:11px; color:var(--text3); margin:8px 0; }

  /* Body */
  .rcard-body { display:grid; grid-template-columns:1fr 1.5fr; gap:28px; margin:20px 0; }

  .rcard-section-title {
    font-size:11px; font-weight:700; text-transform:uppercase;
    letter-spacing:0.12em; color:var(--text3); border-bottom:1px solid var(--border);
    padding-bottom:8px; margin-bottom:14px;
  }

  /* Ingredients */
  .ing-row { margin-bottom:10px; }
  .ing-row.primary { padding:8px 0; border-bottom:1px dotted var(--border); }
  .ing-left  { display:flex; align-items:baseline; gap:8px; }
  .ing-right { display:flex; align-items:center; gap:6px; margin-top:2px; }
  .ing-qty   { font-size:12px; font-weight:700; color:var(--gold); min-width:60px; }
  .ing-item  { font-size:13px; color:var(--text); }
  .ing-heb   { font-size:16px; }
  .ing-group { font-size:9px; font-weight:600; text-transform:uppercase; letter-spacing:0.08em; }
  .ing-note  { font-size:10px; color:var(--text3); font-style:italic; margin-top:2px; padding-left:68px; }

  .ing-divider { font-size:10px; color:var(--text3); text-align:center; margin:10px 0; letter-spacing:0.15em; }

  .ing-row.support { display:flex; align-items:center; gap:8px; padding:3px 0; }
  .ing-heb-small   { font-size:13px; }
  .ing-item-small  { font-size:11px; color:var(--text2); }

  /* Method */
  .step-row { display:flex; gap:14px; margin-bottom:16px; align-items:flex-start; }
  .step-num  { display:flex; flex-direction:column; align-items:center; min-width:36px;
    background:var(--bg3); border-radius:6px; padding:5px; }
  .fib-num   { font-size:15px; font-weight:700; color:var(--gold); line-height:1; }
  .fib-label { font-size:8px; color:var(--text3); }
  .step-text { font-size:12px; color:var(--text2); line-height:1.7; margin:0; }

  /* Notes */
  .rcard-notes { background:var(--bg2); border-radius:var(--radius-sm);
    padding:14px 18px; margin:16px 0 0; }
  .notes-title { font-size:11px; font-weight:700; color:var(--gold);
    text-transform:uppercase; letter-spacing:0.1em; margin-bottom:10px; }
  .note-line { font-size:11px; color:var(--text2); line-height:1.7; margin:4px 0; font-style:italic; }

  /* Footer */
  .rcard-footer { text-align:center; margin-top:20px; }
  .footer-text  { font-size:10px; color:var(--text3); margin:4px 0; }

  /* Actions */
  .action-bar { display:flex; justify-content:center; padding:14px 0 0; }
  .print-btn {
    padding:9px 24px; border-radius:99px;
    border:1.5px solid var(--gold); background:transparent;
    color:var(--gold); font-size:13px; font-weight:600; cursor:pointer;
    transition:background 0.15s, color 0.15s;
  }
  .print-btn:hover { background:var(--gold); color:#fff; }

  .loading-msg { text-align:center; color:var(--text3); padding:40px; }

  /* Print styles */
  @media print {
    .action-bar { display:none; }
    .recipe-page { padding:0; }
    .recipe-card { border:none; box-shadow:none; }
  }
</style>
