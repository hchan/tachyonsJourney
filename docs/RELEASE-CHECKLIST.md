# Release checklist: first public web build

Scope: what stands between local `master` and a playable public build on GitHub Pages
(`/tachyonsJourney/`). Source: repo state on 2026-11-30 (tickets, `public/assets/LICENSES.md`,
`docs/ASSET-LICENSES.md`, `docs/OPTIMISTIC-CI.md`). Status: planning; nothing below is done
unless its ticket says `done`. Epic: [T-0090](../tickets/T-0090-public-web-build.md).

## What exists today

- `corepack pnpm gate` (nine steps: `typecheck`, `lint`, `docs:planned`, `depcruise`, `scan`,
  `test`, `build`, `size`, then `node tools/ci/glb-budget.ts`) and `ci.yml` on GitHub.
- `pages.yml`: manual-dispatch deploy with `VITE_BASE=/<repo>/` (T-0010). The build job runs
  only on `refs/heads/master` and runs `corepack pnpm gate` before the `VITE_BASE` build
  (T-0146), then runs `node tools/ci/release-assets.ts` (T-0091). Owner step: restrict the `github-pages`
  environment to master in GitHub settings.
- `PreloadScene` survives a missing asset: a failed file is recorded in the registry under
  `missingAssets` and the game still goes to the Title (T-0271). Scenes that play a sound or
  use `particle` must check it exists; `BigBangScene` does not yet (follow-up filed).
- `src/game/licenses.test.ts`: every file under `public/assets/` has a row. It does not stop
  UNKNOWN rows from shipping.
- `ThreeHost`, `PlanetStage` and the Title wiring are in; their browser behaviour is
  unverified (T-0020 Results).
- `pnpm build` warns about chunks over 500 kB (Phaser; three is already a lazy chunk).

## Ranked checklist

### Blockers (no public build until each is ticked)

| # | Item | Ticket | Waits on |
|---|---|---|---|
| 1 | ~~Music "Loving Everything I Find" licence UNKNOWN~~ RESOLVED: dropped by T-0092 | T-0092 | D1 (decided) |
| 2 | ~~Stoney Billy font licence UNKNOWN~~ RESOLVED: dropped by T-0092 | T-0092 | D2 (decided) |
| 3 | ~~Three sound effects and `particle.png` have no provenance~~ RESOLVED: dropped by T-0092; the particle is drawn at runtime | T-0092 | D3 (decided) |
| 4 | Owner-made sprites unconfirmed; Tangerine OFL not proven in file | T-0095 | D4, D5 (both decided) |
| 5 | Deploy must refuse any non-`cleared` shipped asset | T-0091 | none |
| 6 | Automated browser smoke test on the Pages base path (loads, no errors, no 404, no outside requests, Title to first beat) | T-0093 (dropped; uses the `tools/qa` runner) | D10 (decided) |
| 7 | Two-canvas browser verification (alignment, taps, memory back to baseline, one context, no-WebGL2 fallback) | T-0096, T-0060 | none; a fail needs D8 |
| 8 | Accessibility and photosensitivity pass (Big Bang flashes at most 3 per second) | T-0044 | none |
| 9 | Credits screen listing every shipped asset's author and licence | T-0059 | T-0095 |
| 10 | Privacy note page (no data collected, local save only) | T-0097 | D6 |
| 11 | Release candidate dry run and owner go | T-0099 | all above |

### Nice to have (can ship without)

| Item | Ticket |
|---|---|
| Per-chunk size budgets and a separate Phaser vendor chunk (removes the 500 kB warning) | T-0094 |
| Friendly message when the game cannot start; storage fallback in private mode | T-0098 |
| Browser matrix (Safari, iOS Safari, Firefox), 30 fps floor (sound already suspends on a hidden tab, `src/game/shell.ts`) | T-0056 |
| Kid playtest and local feedback button | T-0045 |
| Favicon and share image (after the icon is confirmed owner-made) | follow-up |
| Lazy-load mini-game scenes | follow-up |

## Owner decisions

On 2026-12-01 the owner delegated these questions ("you decide"). All of D1 to D11 are decided; D12 is an owner step at release.

| Id | Question | Default if no answer | Decision (2026-12-01) |
|---|---|---|---|
| D1 | Music: where did it come from and may a public web game use it? Or replace (CC0 track, commission) or ship silent? | Drop it; ship without music | DECIDED: drop. Ship without music. |
| D2 | Stoney Billy: source and licence (web embedding, commercial)? Or replace with an OFL display font? | Drop it; use the Tangerine/serif stack | DECIDED: drop. Use the Tangerine/serif stack. |
| D3 | The three sound effects and `particle.png`: who made them? | Drop the sounds; draw the particle at runtime | DECIDED: drop the sounds; draw the particle at runtime. |
| D4 | Confirm in writing that the Tachyon sprites and the two balls are your own work | Not cleared; blocks release | DECIDED 2026-12-01: the legacy sprites, balls and icon are the owner's own work, made in a simple paint program; they will be replaced by new art. Rows are `owner-made` in ASSET-LICENSES.md. |
| D5 | Where was Tangerine downloaded (to prove OFL-1.1)? | Builder checks the upstream Google Fonts release | DECIDED: the builder checks the upstream Google Fonts OFL-1.1 release. |
| D6 | Contact line on the privacy page (none, or a project address) | Placeholder; blocks release | DECIDED: no contact. The page says no data is collected and gives no contact line. |
| D7 | Is the GitHub repo public? The unlicensed music and font sit in `legacy/` and git history, which is distribution in itself if the repo is public | Ask before any push | DECIDED 2026-12-01: rewrite history to remove the unlicensed music, font, Arial bitmap fonts, sound effects and particle texture, then force-push. The rewrite itself is `(planned)`; the main session runs it. The files are already out of `public/`. |
| D8 | If three fails the browser checks (iPhone fps, alignment), accept plan B from ADR 0002 (bake 3D to sprites or video)? | Hold the release on the 3D planet | DECIDED: accept plan B from ADR 0002 (bake the 3D to sprites or video) instead of holding the release. |
| D9 | Accept the bundle budgets in T-0094 (first load about measured + 10%, app 150 kB gzip, three 200 kB gzip)? | Use those numbers | DECIDED 2026-12-01: accept the T-0094 budgets. |
| D10 | Approve the new devDependency `@playwright/test` (browser download at install and in CI) | Needed for blocker 6 | DECIDED 2026-12-01: no `@playwright/test`. Blocker 6 uses the repo's own `tools/qa` headless-Chrome runner. |
| D11 | Scope of the first build: all 11 written chapters have a real mini-game (`src/game/scenes/minigameMap.ts`) and chapter 10 is a placeholder. Ship as an "early preview" now, or wait for chapter 10 and more polish? | Early preview, labelled | DECIDED: ship an early preview, labelled, with chapter 10 as its placeholder. Update: chapter 10 is now a draft chapter, "The Runaway Galaxies" (T-0040). Annotation (T-1358): `minigameMap.ts` now maps `ch10.game` and `ch10.redshift` to the Redshift scene, so all 12 chapters have a real mini-game; chapter 10 is still a draft (T-0812) pending owner approval of its story. The decision above is unchanged. |
| D12 | Switch Settings > Pages > Source from the old `gh-pages` branch to GitHub Actions | Owner step, at release | Owner step, at release. Unchanged. |

## Release steps (planned, run by T-0099)

1. On a clean copy of local `master`: `corepack pnpm install --frozen-lockfile`, then
   `corepack pnpm gate` exits 0.
2. `VITE_BASE=/tachyonsJourney/ corepack pnpm build`, then
   `node tools/ci/release-assets.ts` exits 0.
3. `corepack pnpm qa smoke --local` exits 0 (see [PLAYTEST.md](PLAYTEST.md)).
4. Manual: real iPhone (fps, rotation), desktop Safari and Firefox, keyboard-only play,
   reduced motion on; Big Bang watched for flashes.
5. Play chapter 1 to the end once; no dead end, every failed mini-game offers retry, hint
   or skip.
6. Owner says go; the owner asks for the push (`corepack pnpm ci:push-gate`), flips the
   Pages source (D12) and runs the Pages workflow.

## Serial order on shared files

`public/assets/LICENSES.md`: T-0092, then T-0095, then T-0059. `package.json` and the
lockfile: T-0094 (T-0093 is dropped, D10). `src/main.ts`: T-0096, then T-0098.
The browser matrix ticket (T-0056, done) dropped
`tools/ci/size-check.ts` from its `files:` (T-0094 owns it).

## Related

[ASSET-LICENSES.md](ASSET-LICENSES.md), [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md),
[DEFINITION-OF-DONE.md](DEFINITION-OF-DONE.md), [adr/0002-two-canvases.md](adr/0002-two-canvases.md).
