# Bundle size

`node tools/ci/size-check.ts [dist]` (T-0094) measures the JS chunks in `dist/assets`, prints a
table of raw and gzip sizes, and exits 1 when a chunk is over budget (2 when there is no build).
It runs as `corepack pnpm size`, the last step of `gate` (after `build`). `vite.config.ts` splits
Phaser and three into `phaser-*.js` and `three-*.js` vendor chunks (T-0274).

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

## Measured 2026-11-30 (after the vendor split, T-0274)

| Chunk | Raw kB | Gzip kB |
|---|---|---|
| `phaser-*.js` | 1366.93 | 356.83 |
| `three-*.js` (lazy) | 742.28 | 187.43 |
| `index-*.js` (entry) | 112.03 | 36.44 |
| largest mini-game chunk (`PlatformerGame-*`) | 6.42 | 2.73 |

## Budgets (gzip, PROVISIONAL until the owner sets them, D9)

| Kind | Budget |
|---|---|
| `phaser*` | measured x 1.1, about 392 kB |
| entry (`index-*`) | measured x 1.1, about 40 kB |
| `three*` | 200 kB |
| any other chunk | 150 kB |

The constants live in `BUDGETS` in `tools/ci/size-check.ts`. `build.chunkSizeWarningLimit` is
1500 kB so Vite does not warn about the Phaser chunk; the budgets above are the real limit.
