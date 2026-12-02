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

## Latest numbers

(planned) No recorded run yet.

## Budget

(planned) A frame-time and memory budget, once there are numbers from the PC.

## Startup chunks (T-0552, T-0612)

The `story` chunk holds the story data the startup path needs. `src/story/glossary.ts`, `discoveries.ts` and `cosmicCalendar.ts` are excluded from it in `vite.config.ts`, because only lazy panels import them; they build into those panels' lazy chunks. Story chunk gzip went from 19.09 kB to 14.05 kB. Budgets are unchanged (`tools/ci/size-check.ts`).
