# Performance

The `perf` QA suite records how the game runs. It only records: there is no budget yet.

## What it measures

At Title and in each set piece (`setpiece-bigbang`, `setpiece-wormhole`) it samples for 3 seconds and records:

- Frame time, p50 and p95 in ms (from `requestAnimationFrame` deltas, nearest-rank).
- Draw calls per frame, averaged (WebGL draw functions are counted in the page).
- Geometries and textures held by the three.js renderer (`renderer.info.memory`, through `window.__tjProbe.memory()`).
- `webglRenderer`: the GPU name the page sees. Never a host.

The suite fails only if the page throws an error or a frame-time sample is missing (a place that could not be reached counts as missing). Headless Chrome with no GPU reports a software renderer, so compare numbers only from the same `webglRenderer`.

## How to run

```
node tools/qa/run.ts perf
```

Default mode uses the GPU PC when it can, else the laptop. `--local` forces the laptop, `--remote` forces the PC. The run builds with `VITE_E2E=1` (the probe is needed), and writes `perf.json` and `report.json` to the out dir (`~/.scratch/qa/perf-<stamp>/` unless `--out`). See [PLAYTEST.md](PLAYTEST.md) for the browser safety rules.

## Seeded set pieces

For each set piece the suite works in this order: it seeds the save in `localStorage` (or clears it when the set piece has no progress to seed), loads the page, presses Continue on Title (New game when there is no seeded progress), dismisses the opening card by pressing its Continue if the card appears (it gates a chapter's first story step and is absent mid-chapter), waits for the set piece's scene to become active, then samples frame times.

- Save key: `tachyons-journey.save`.
- `SEED_SAVE_VERSION` is 2. A v1 ch12 save resets to step 0, so the seed must be v2.
- `CHAPTER_ORDER` lists the 12 chapters in order. Every chapter before the target counts as done, so Continue lands on the seeded step.
- `SETPIECES` has two entries:
  - `setpiece-bigbang`: chapter `ch01-she-said-yes`, step index 4.
  - `setpiece-wormhole`: chapter `ch12-you-found-me`, step index 6.
- `seedHasProgress` is true only when the step index is above 0 or the chapter is not the first. A seed with no progress gives a Title with no Continue, so the suite uses New game instead.

## Latest numbers

(planned) No recorded run yet.

## Budget

(planned) A frame-time and memory budget, once there are numbers from the PC.

## Startup chunks (T-0552, T-0612)

The `story` chunk holds the story data the startup path needs. `src/story/glossary.ts`, `discoveries.ts` and `cosmicCalendar.ts` are excluded from it in `vite.config.ts`, because only lazy panels import them; they build into those panels' lazy chunks. Story chunk gzip went from 19.09 kB to 14.05 kB. Budgets are unchanged (`tools/ci/size-check.ts`).
