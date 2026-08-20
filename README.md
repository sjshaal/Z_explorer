# Zohar Explorer

Pattern-analysis dashboard for the Vilna edition of the Zohar — 72-Name gematria hits, Fibonacci runs, Sefirot dominance, sacred sequences, and more.

**Live preview:** https://sjshaal.github.io/Z_explorer/

## Features

- **Overview** — passage/word counts, 72-Name gematria hits, Fibonacci run totals, Sefirot group dominance
- **72 Names Explorer** — search by meaning, gematria, or Sefirot group
- **Fibonacci & φ** — runs by parasha, enriched teachings, golden pairs
- **Sacred Sequences** — equations, Sefirot values, prime passages
- **Parasha Heatmap** — Sefirot-group density across every weekly portion
- 5D Geometry, Music, Art, Voice, and FFT views

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Built with SvelteKit (`adapter-static`), Vite, and D3.
