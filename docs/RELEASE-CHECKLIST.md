# Release checklist: first public web build

Scope: what stands between local `master` and a playable public build on GitHub Pages
(`/tachyonsJourney/`). Source: repo state on 2026-12-20 (tickets, `public/assets/LICENSES.md`,
`docs/ASSET-LICENSES.md`, `docs/OPTIMISTIC-CI.md`). Status: the code side is mostly done
(blockers 5, 8, 9, 10 and nice-to-haves T-0094, T-0098, T-0056); open are the owner items
(blockers 4 and 11) and the kid playtest (T-0045). The two-canvas browser check passed
headless on 2026-12-20. A row is done only when its ticket says `done`; `tools/ci/release-checklist-doc.test.ts`
checks this. Epic: [T-0090](../tickets/T-0090-public-web-build.md).

## What exists today

- `corepack pnpm gate` (see `gate` in `package.json`: `typecheck`, `lint`, `docs:planned`, `depcruise`, `scan`,
  `test`, `build`, `size`, `node tools/ci/glb-budget.ts`, then `node tools/ci/no-network.ts` on the fresh `dist/`) and `ci.yml` on GitHub.
- `pages.yml`: manual-dispatch deploy with `VITE_BASE=/<repo>/` (T-0010). The build job runs
  only on `refs/heads/master` and runs `corepack pnpm gate` before the `VITE_BASE` build
  (T-0146), then runs `node tools/ci/release-assets.ts` (T-0091, done: the deploy refuses any
  non-`cleared` shipped asset) and `node tools/ci/release-todo.ts`. Owner step: restrict the `github-pages`
  environment to master in GitHub settings.
- `PreloadScene` survives a missing asset: a failed file is recorded in the registry under
  `missingAssets` and the game still goes to the Title (T-0271). `BigBangScene` skips a missing
  texture and still runs its beats and finish (T-0325).
- `index.html` has an inline SVG favicon; mini-game scenes load lazily
  (`src/game/scenes/lazyScenes.ts`); `vite.config.ts` sets `chunkSizeWarningLimit`.
- `public/privacy.html` (T-0097), the credits panel (T-0059), the fatal-error screen
  (`src/game/bootGuard.ts`, T-0098) and the accessibility pass (T-0044) are in.
- `src/game/licenses.test.ts`: every file under `public/assets/` has a row. It does not stop
  UNKNOWN rows from shipping.
- `ThreeHost`, `PlanetStage` and the Title wiring are in; their browser behaviour passed the
  headless two-canvas checks on 2026-12-20 (ADR 0002 is Accepted).
- Phaser and three are separate vendor chunks; sizes are reported, with no limit (`node tools/ci/size-check.ts`,
  T-0094, see [BUNDLE-SIZE.md](BUNDLE-SIZE.md)).

## Ranked checklist

### Blockers (no public build until each is ticked)

| # | Item | Ticket | Waits on |
|---|---|---|---|
| 1 | ~~Music "Loving Everything I Find" licence UNKNOWN~~ RESOLVED, T-0092 done: music dropped | T-0092 | D1 (decided) |
| 2 | ~~Stoney Billy font licence UNKNOWN~~ RESOLVED, T-0092 done: dropped | T-0092 | D2 (decided) |
| 3 | ~~Three sound effects and `particle.png` have no provenance~~ RESOLVED, T-0092 done: dropped; the particle is drawn at runtime | T-0092 | D3 (decided) |
| 4 | DONE: owner-made sprites recorded as `owner-made`; Tangerine OFL-1.1 was checked against upstream, and the unused font was later removed, so no font files ship | T-0095, T-2065 (done) | none |
| 5 | DONE: deploy refuses any non-`cleared` shipped asset (`release-assets.ts`) | T-0091 (done) | none |
| 6 | DONE: automated browser smoke test on the Pages base path (loads, no errors, no 404, no outside requests, Title to first beat); `node tools/qa/run.ts smoke --local --base /tachyonsJourney/` printed "smoke: ok" in the 2026-12-20 dry run | T-0093 (dropped; uses the `tools/qa` runner) | none |
| 7 | DONE: two-canvas browser verification passed headless 2026-12-20 (alignment matrix 30/30, 50 Title cycles, context loss, no-WebGL2 fallback; memory back to baseline, one context) | T-0022 (done; the checks ran against its Title backdrop; ADR 0002 accepted) | none |
| 8 | DONE: accessibility and photosensitivity pass (Big Bang flashes at most 3 per second) | T-0044 (done) | none |
| 9 | DONE: credits screen listing every shipped asset's author and licence | T-0059 (done) | none |
| 10 | DONE: privacy note page (no data collected, local save only) | T-0097 (done) | D6 |
| 11 | Release candidate dry run and owner go (open: the headless dry run passed on 2026-12-20 and again on 2026-12-28, see "Dry run 2026-12-28"; T-0099 now waits only for the owner's go) | T-0099 | the owner's go |

### Nice to have (can ship without)

| Item | Ticket |
|---|---|
| DONE: per-chunk size report (limits dropped in T-1879) and a separate Phaser vendor chunk | T-0094 (done) |
| DONE: friendly message when the game cannot start; storage fallback in private mode | T-0098 (done) |
| DONE: browser matrix and 30 fps floor (sound suspends on a hidden tab, `src/game/shell.ts`) | T-0056 (done) |
| Kid playtest and local feedback button | T-0045 |
| Favicon (done, inline SVG in `index.html`); share image (planned, after the icon is confirmed owner-made) | follow-up |
| Lazy-load mini-game scenes (done, `src/game/scenes/lazyScenes.ts`) | follow-up |

## Owner decisions

On 2026-12-01 the owner delegated these questions ("you decide"). All of D1 to D11 are decided; D12 is an owner step at release.

| Id | Question | Default if no answer | Decision (2026-12-01) |
|---|---|---|---|
| D1 | Music: where did it come from and may a public web game use it? Or replace (CC0 track, commission) or ship silent? | Drop it; ship without music | DECIDED: drop. Ship without music. |
| D2 | Stoney Billy: source and licence (web embedding, commercial)? Or replace with an OFL display font? | Drop it; use the Tangerine/serif stack | DECIDED: drop. Use the Tangerine/serif stack. Since T-2065: the serif stack only. |
| D3 | The three sound effects and `particle.png`: who made them? | Drop the sounds; draw the particle at runtime | DECIDED: drop the sounds; draw the particle at runtime. |
| D4 | Confirm in writing that the Tachyon sprites and the two balls are your own work | Not cleared; blocks release | DECIDED 2026-12-01: the legacy sprites, balls and icon are the owner's own work, made in a simple paint program; they will be replaced by new art. Rows are `owner-made` in ASSET-LICENSES.md. |
| D5 | Where was Tangerine downloaded (to prove OFL-1.1)? | Builder checks the upstream Google Fonts release | DECIDED: the builder checks the upstream Google Fonts OFL-1.1 release. No longer needed: T-2065 removed the font. |
| D6 | Contact line on the privacy page (none, or a project address) | Placeholder; blocks release | DECIDED: no contact. The page says no data is collected and gives no contact line. |
| D7 | Is the GitHub repo public? The unlicensed music and font sit in `legacy/` and git history, which is distribution in itself if the repo is public | Ask before any push | DECIDED 2026-12-01: rewrite history to remove the unlicensed music, font, Arial bitmap fonts, sound effects and particle texture, then force-push. The rewrite itself is `(planned)`; the main session runs it. The files are already out of `public/`. |
| D8 | If three fails the browser checks (frame rate on laptop and desktop browsers, alignment; phone play was cancelled 2026-12-17), accept plan B from ADR 0002 (bake 3D to sprites or video)? | Hold the release on the 3D planet | DECIDED: accept plan B from ADR 0002 (bake the 3D to sprites or video) instead of holding the release. |
| D9 | Accept the bundle budgets in T-0094 (first load about measured + 10%, app 150 kB gzip, three 200 kB gzip)? | Use those numbers | DECIDED 2026-12-01: accept the T-0094 budgets. |
| D10 | Approve the new devDependency `@playwright/test` (browser download at install and in CI) | Needed for blocker 6 | DECIDED 2026-12-01: no `@playwright/test`. Blocker 6 uses the repo's own `tools/qa` headless-Chrome runner. |
| D11 | Scope of the first build: all 12 chapters have a real mini-game (`src/game/scenes/minigameMap.ts` maps `ch10.game` and `ch10.redshift` to the Redshift scene, T-1358), and all 12 chapters are approved by the owner (chapter 10 on 2026-12-17, the other 11 on 2026-12-19; T-1663). Ship as an "early preview" now, or wait for more polish? | Early preview, labelled | DECIDED: ship an early preview, labelled, with all 12 chapters approved (when decided, chapter 10 was still a draft). |
| D12 | Switch Settings > Pages > Source from the old `gh-pages` branch to GitHub Actions | Owner step, at release | Owner step, at release. Unchanged. |

## Release steps (T-0099; run headless twice, see the dry runs below)

1. On a clean copy of local `master`: `corepack pnpm install --frozen-lockfile`, then
   `corepack pnpm gate` exits 0.
2. `VITE_BASE=/tachyonsJourney/ corepack pnpm build`, then
   `node tools/ci/release-assets.ts` and `node tools/ci/release-todo.ts` exit 0 (`pages.yml` runs both).
3. `corepack pnpm qa smoke --local` exits 0 (see [PLAYTEST.md](PLAYTEST.md)).
4. Manual: desktop Safari and Firefox (phone play was cancelled 2026-12-17), keyboard-only play,
   reduced motion on; Big Bang watched for flashes.
5. Play chapter 1 to the end once; no dead end, every failed mini-game offers retry, hint
   or skip.
6. Owner says go; the owner asks for the push (`corepack pnpm ci:push-gate`), flips the
   Pages source (D12) and runs the Pages workflow.

## Dry run 2026-12-28 (a231b2bd)

Repeated after the graphics work (T-1933 and its follow-ups), on a fresh clone of local `master` at
a231b2bd, on the laptop, with its own headless Chrome. Every command exited 0.

| Step | Command | Exit | Finished, time taken |
|---|---|---|---|
| 1 | `corepack pnpm install --frozen-lockfile` | 0 | 18:12 |
| 1 | `corepack pnpm gate` | 0 | 18:14, 157 s |
| 2 | `VITE_BASE=/tachyonsJourney/ corepack pnpm build` | 0 | 18:14 |
| 2 | `node tools/ci/release-assets.ts` | 0 | 18:14 |
| 2 | `node tools/ci/release-todo.ts` | 0 | 18:14 |
| 3 | `node tools/qa/run.ts smoke --local --base /tachyonsJourney/` ("smoke: ok") | 0 | 18:15, 13 s |
| 5 | `node tools/qa/suites/playthrough.ts --cycles 2` (chapter 1 to 12, ending reached, Title memory equals the first reading) | 0 | 18:23, 471 s |
| 5 | the same with `--reduced` (prefers-reduced-motion) | 0 | 18:29, 413 s |
| extra | `node tools/qa/run.ts context-loss --local` (memory back to baseline) | 0 | 18:30, 7 s |
| extra | `node tools/qa/run.ts matrix --local` | 0 | 18:30, 54 s |
| extra | `node tools/qa/run.ts title --local` | 0 | 18:31, 51 s |
| extra | `node tools/qa/run.ts trailer --local` | 0 | 18:32, 48 s |
| extra | `node tools/qa/run.ts textmax --local` (no game failed) | 0 | 18:41, 509 s |

Skipped: the picture comparison. `node tools/qa/run.ts visual --local` exits 0 and prints "visual: ok",
but it skipped all four screens, because no reference pictures are committed for this platform. It
proves nothing about how the game looks.

Not run: step 4 (manual desktop Safari and Firefox, keyboard-only play), for the same reason as in the
2026-12-20 run. Step 6 stays the owner's, and row 11 stays open.

Landed after this run: T-2125 (an ending's backdrop holds still when reduced motion is switched on). It
passed the landing check (typecheck, lint, tests), but the browser suites were not repeated.

## Dry run 2026-12-20 (7bfa2cd4)

The main session ran the steps above on a fresh clone of local `master` at 7bfa2cd4, on the laptop,
with its own headless Chrome. Every command exited 0.

| Step | Command | Exit | Time |
|---|---|---|---|
| 1 | `corepack pnpm install --frozen-lockfile` | 0 | 01:08 |
| 1 | `corepack pnpm gate` (ends with the post-build no-network scan, T-1684) | 0 | 01:10, 118 s |
| 2 | `VITE_BASE=/tachyonsJourney/ corepack pnpm build` | 0 | 01:10 |
| 2 | `node tools/ci/release-assets.ts` ("all shipped assets shippable (cleared or owner-made)") | 0 | 01:10 |
| 2 | `node tools/ci/release-todo.ts` ("no TODO(owner) in the build") | 0 | 01:10 |
| 3 | `node tools/qa/run.ts smoke --local --base /tachyonsJourney/` ("smoke: ok") | 0 | 01:10 |
| 5 | `node tools/qa/suites/playthrough.ts --cycles 2` (chapter 1 to 12, ending reached, Title memory equals the first reading) | 0 | 01:17, 385 s |
| 5 | the same with `--reduced` (prefers-reduced-motion) | 0 | 01:23, 352 s |

Not run: step 4 (manual desktop Safari and Firefox, keyboard-only play). All testing is headless by
the owner's rule (2026-12-19), so the headless Chrome matrix (T-1681) and both playthroughs stand in
for it; no real Safari or Firefox was tried. Step 6 (the owner's go, the push, the Pages source flip
D12 and the Pages workflow) stays the owner's. Row 11 stays open: T-0099 waits only for the owner's go.

## Serial order on shared files

`public/assets/LICENSES.md`: T-0092, then T-0095 (done), then T-0059. `package.json` and the
lockfile: T-0094 (T-0093 is dropped, D10). `src/main.ts`: T-0096, then T-0098.
The browser matrix ticket (T-0056, done) dropped
`tools/ci/size-check.ts` from its `files:` (T-0094 owns it).

## Related

[ASSET-LICENSES.md](ASSET-LICENSES.md), [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md),
[DEFINITION-OF-DONE.md](DEFINITION-OF-DONE.md), [adr/0002-two-canvases.md](adr/0002-two-canvases.md).
