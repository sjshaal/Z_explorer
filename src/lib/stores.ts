import { writable, derived } from 'svelte/store';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DivineName {
  n: number;
  heb: string;
  name: string;
  meaning: string;
  attr: string;
  gem: number;
  group: string;
  sacredNote?: string;
  total: number;
  byParasha: Record<string, number>;
}

export interface GroupTotal {
  group: string;
  total: number;
  pct: number;
}

export interface FibSection {
  section: string;
  runs: number;
  density: number;
}

export interface EnrichedTerm {
  term: string;
  label: string;
  enrichment: number;
  fibCount: number;
  globalCount: number;
}

export interface TopRun {
  ref: string;
  section: string;
  values: number[];
  length: number;
  maxError: number;
  contextBefore: string[];
  contextAfter: string[];
  termHits: string[];
  sacredVals: string[];
}

export interface NamesData {
  meta: { totalPassages: number; totalWords: number; totalHits: number };
  nameStats: DivineName[];
  groupTotals: GroupTotal[];
  attrBreakdown: { attr: string; hits: number }[];
  topFolios: { ref: string; section: string; hits: number; distinctNames: number; nameNums: number[] }[];
  sharedGems: { gem: number; names: { n: number; heb: string; name: string }[] }[];
}

export interface FibData {
  metadata: { totalRuns: number };
  enrichedTerms: EnrichedTerm[];
  sectionDensity: FibSection[];
  topRuns: TopRun[];
}

export interface SacredEquations {
  oneAndLove?: { echad: number; ahavah: number; sum: number; yhvh: number };
  triangleOfLove?: { n: number; tn: number; yhvhPlusAdonai: number };
  genesisVerse?: { total: number; t73: number; factors: number[] };
  sefirotYetzirah?: { t21: number; gates: number };
  malkhutPerfect?: { malkhut: number; perfectNumber: boolean };
  gevurahCube?: { gevurah: number; sixCubed: number };
}

export interface SeqData {
  metadata: { generated: string; totalWords: number; passages: number };
  sacredEquations: SacredEquations;
  sefirot: { name: string; hebrew: string; val: number; prime: boolean; triangular: number | null; perfect: boolean; square: number | null }[];
  topGoldenPairs: { ref: string; section: string; a: number; b: number; wordA: string; wordB: string; ratio: number }[];
  topFibRuns: { ref: string; section: string; values: number[]; maxError: number }[];
  primePassages: { ref: string; section: string; total: number }[];
}

// ─── Raw data stores (populated on load) ──────────────────────────────────────

export const namesData  = writable<NamesData | null>(null);
export const fibData    = writable<FibData | null>(null);
export const seqData    = writable<SeqData | null>(null);
export const letterFreq = writable<Record<string, Record<string, number>> | null>(null);
export const dataReady  = writable(false);

// ─── UI state ─────────────────────────────────────────────────────────────────

export type Tab = 'overview' | 'names' | 'fibonacci' | 'sequences' | 'parasha';
export type View = 'graph' | 'tree' | 'timeline' | 'table';

export const activeTab  = writable<Tab>('overview');
export const activeView = writable<View>('graph');

export interface SearchState {
  query: string;           // free text
  gemValue: string;        // filter by gematria number
  attr: string;            // filter by attribute category
  parasha: string;         // filter by parasha
  group: number | -1;      // sefirot group 0–7, or -1 for all
  minHits: number;
}

export const search = writable<SearchState>({
  query: '', gemValue: '', attr: '', parasha: '', group: -1, minHits: 0,
});

export const selectedName = writable<DivineName | null>(null);
export const hoveredName  = writable<DivineName | null>(null);

// ─── Derived: filtered name list ──────────────────────────────────────────────

export const filteredNames = derived([namesData, search], ([$data, $s]) => {
  if (!$data) return [];
  return $data.nameStats.filter(nm => {
    if ($s.query) {
      const q = $s.query.toLowerCase();
      const hit = nm.name.toLowerCase().includes(q)
        || nm.meaning.toLowerCase().includes(q)
        || nm.heb.includes($s.query)
        || nm.attr.toLowerCase().includes(q);
      if (!hit) return false;
    }
    if ($s.gemValue) {
      if (String(nm.gem) !== $s.gemValue.trim()) return false;
    }
    if ($s.attr && $s.attr !== 'all') {
      if (nm.attr !== $s.attr) return false;
    }
    if ($s.parasha && $s.parasha !== 'all') {
      if (!nm.byParasha[$s.parasha]) return false;
    }
    if ($s.group !== -1) {
      if (Math.floor((nm.n - 1) / 9) !== $s.group) return false;
    }
    if ($s.minHits > 0 && nm.total < $s.minHits) return false;
    return true;
  });
});

// ─── Derived: all parashas from name data ─────────────────────────────────────

export const parashaList = derived(namesData, ($data) => {
  if (!$data) return [];
  const set = new Set<string>();
  for (const nm of $data.nameStats) {
    for (const p of Object.keys(nm.byParasha)) set.add(p);
  }
  return [...set].sort();
});

export const attrList = derived(namesData, ($data) => {
  if (!$data) return [];
  return [...new Set($data.nameStats.map(n => n.attr))].sort();
});

// ─── Sefirot group metadata ────────────────────────────────────────────────────

export const GROUP_META = [
  { label: 'Chesed',  en: 'Mercy',       cssVar: 'var(--chesed)',  idx: 0 },
  { label: 'Din',     en: 'Judgment',    cssVar: 'var(--din)',     idx: 1 },
  { label: 'Tiferet', en: 'Beauty',      cssVar: 'var(--tiferet)', idx: 2 },
  { label: 'Netzach', en: 'Eternity',    cssVar: 'var(--netzach)', idx: 3 },
  { label: 'Hod',     en: 'Splendor',    cssVar: 'var(--hod)',     idx: 4 },
  { label: 'Yesod',   en: 'Foundation',  cssVar: 'var(--yesod)',   idx: 5 },
  { label: 'Malkhut', en: 'Kingdom',     cssVar: 'var(--malkhut)', idx: 6 },
  { label: 'Ein Sof', en: 'Infinite',    cssVar: 'var(--einsof)',  idx: 7 },
];
