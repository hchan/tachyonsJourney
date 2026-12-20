# Bundle size

`node tools/ci/size-check.ts [dist]` (T-0094) measures the JS chunks in `dist/assets`, prints a
table of raw and gzip sizes, and exits 1 when a chunk is over budget (2 when there is no build).
It runs as `corepack pnpm size`, the last step of `gate` (after `build`). `vite.config.ts` splits
Phaser and three into `phaser-*.js` and `three-*.js` vendor chunks (T-0274).

## History: measured 2026-11-30 (before any splitting)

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

## History: measured 2026-11-30 (after the vendor split, T-0274)

| Chunk | Raw kB | Gzip kB |
|---|---|---|
| `phaser-*.js` | 1366.93 | 356.83 |
| `three-*.js` (lazy) | 742.28 | 187.43 |
| `index-*.js` (entry) | 112.03 | 36.44 |
| largest mini-game chunk (`PlatformerGame-*`) | 6.42 | 2.73 |

## Budgets (gzip, accepted by the owner 2026-12-01, D9)

| Kind | Budget |
|---|---|
| `phaser*` | 356.83 kB measured x 1.1 = 392.51 kB |
| entry (`index-*`) | 36.15 kB (T-1691, 2026-12-20: 34.43 kB measured x 1.05, the Title's trailer button and `Director.playTrailer` from T-1687; was 34.29 kB from T-1405, 2026-12-15: 32.66 kB measured x 1.05, dialogue accessibility code from T-1398 and earlier; was 32.50 kB from T-0926, 2026-12-01; was 29.77 kB x 1.05 = 31.26 kB from T-0552; history: 42.12 kB after T-0440, 44.72 kB later, before story data moved to its own chunk) |
| story (`story-*`) | 19.97 kB (T-1613, 2026-12-19: 19.02 kB measured x 1.05, concept-first story text from T-1606 to T-1610; history: 19.00 kB from T-0552, 18.09 kB measured 2026-12-01 x 1.05; `src/story/**` data loaded at startup) |
| `three*` | 200.00 kB |
| `three-extras*` | 21.21 kB measured x 1.1 = 23.33 kB (T-0472) |
| any other chunk | 150.00 kB |

The constants live in `BUDGETS` in `tools/ci/size-check.ts`. `build.chunkSizeWarningLimit` is
1500 kB so Vite does not warn about the Phaser chunk; the budgets above are the real limit.

## three-extras chunk (T-0440, fixed T-0472)

`vite.config.ts` puts `three/examples/jsm/**` (GLTFLoader, the meshopt decoder) in its own
`three-extras-*.js` chunk. It is fetched only when a GLB is loaded, so `three` core stays at
187.43 kB gzip. The `three` group is listed first and its test excludes `examples/jsm`: with the
broader test listed second (the T-0440 order), Rolldown pulled all of three, core included, into
`three-extras` once `GltfAssets` became reachable (T-0427, reverted). `classify` gives
`three-extras-*` its own budget, so a regression fails `size`.

History, measured 2026-12-01 (T-0472, StoryScene mounts ChapterStage, Vite reporter):

| Chunk | Raw kB | Gzip kB |
|---|---|---|
| `three-*.js` | 742.28 | 187.43 |
| `three-extras-*.js` | 73.71 | 21.21 |
| `ChapterStage-*.js` | 8.51 | 3.67 |

## Explore hub (T-0464)

The Title screen's "Explore the universe" button loads the hub with `import()` on the first click (`openExploreLazy` in `TitleScene.ts`). The hub (`ExplorePanel.ts`) in turn imports the calendar, discoveries and Word book panels, and their data, only when each button is clicked. So none of it is in the entry chunk except the button and the small loader.

History, measured 2026-12-01 (Vite reporter, gzip; the entry budget was then 42.12 kB, now see the table above): entry `index-*.js` 40.52 kB (`size-check` 40.25 kB against that budget, up about 0.14 kB from the 40.11 kB noted above); `ExplorePanel-*` 1.74 kB, `CosmicCalendarPanel-*` 1.80 kB, `DiscoveriesPanel-*` 1.16 kB, `WordBookPanel-*` 2.81 kB. Each of these lazy chunks is far under the 150 kB budget.

## Settings and chapter select panels (T-0762)

`SettingsPanel.ts` and `ChapterSelectPanel.ts` load with `import()` on the click: `openSettingsLazy` and `openChapterSelectLazy` in `TitleScene.ts` (same pattern as the Fact book and Credits), and the pause menu's Settings button in `shell.ts`. A late import after close, shutdown or Resume opens nothing, a second click is ignored, and an import error leaves the screen usable (the Title shows a status line; the pause menu becomes active again).

Measured 2026-12-01 (`size-check`, gzip): entry `index-*.js` 30.62 kB before, 29.22 kB after (raw 96.75 kB to 91.82 kB; the budget is unchanged at 31.26 kB). New lazy chunks: `SettingsPanel-*` 1.91 kB, `ChapterSelectPanel-*` 0.93 kB. `story-*` is unchanged at 14.74 kB.

2026-12-01 (T-0926): the entry budget is now 32.5 kB gzip (was 31.26 kB). The chapter opening card must mount synchronously so keyboard focus lands on Continue, so it lives in the entry chunk; measured entry about 31.76 kB. Only the cosmic calendar date loads lazily.
