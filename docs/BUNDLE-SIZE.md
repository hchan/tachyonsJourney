# Bundle size

`node tools/ci/size-check.ts [dist]` (T-0094) measures the JS chunks in `dist/assets`, prints a
table of raw and gzip sizes, and exits 1 when a chunk is over budget (2 when there is no build).
It is not in `gate` yet; the `size` script, the gate hook and the vendor chunk split are
planned (T-0274).

## Measured 2026-11-30 (before any splitting)

| Chunk | Raw kB | Gzip kB |
|---|---|---|
| `index-*.js` (entry, includes Phaser) | 1461.00 | 387.37 |
| `three.module-*.js` (lazy) | 742.28 | 187.43 |
| `FusionGame-*.js` | 7.62 | 2.98 |
| `DodgeGame-*.js` | 5.99 | 2.61 |
| `RatioMixerGame-*.js` | 5.37 | 2.29 |
| `ZoneBandGame-*.js` | 5.27 | 2.11 |
| `ColourPickGame-*.js` | 4.31 | 2.02 |
| `TimingRingGame-*.js` | 4.02 | 1.75 |

Sizes are from the Vite reporter (1 kB = 1000 bytes). `size-check` gzips the files itself, so
its numbers may differ slightly.

## Budgets (gzip, PROVISIONAL until the owner sets them, D9)

| Kind | Budget |
|---|---|
| entry (`index-*`) | measured + 10%, about 426 kB |
| `three*` | 200 kB |
| any other chunk | 150 kB |

The constants live in `BUDGETS` in `tools/ci/size-check.ts`. After the Phaser vendor split
(T-0274) the entry budget should be re-measured. Vite still warns about chunks over 500 kB until
then (planned: `build.chunkSizeWarningLimit`).
