---
id: T-0096
title: Automate the three.js two-canvas browser checks from T-0020
kind: task
status: dropped
chapter: none
parent: T-0090
size: M
model: sonnet
depends: [T-0093, T-0060, T-0063]
files: [src/three/debugProbe.ts, src/three/debugProbe.test.ts, src/main.ts, tests/e2e/three-canvas.spec.ts, tests/e2e/playwright.config.ts, docs/THREE-BROWSER-CHECKS.md]
---
## Goal
T-0020 left browser items unverified. Automate what a headless Chromium can check, and
write a short manual script for the rest.

- `debugProbe.ts`: when `import.meta.env.VITE_E2E === '1'`, sets
  `window.__tjThree = { memory(), contexts() }` using `getThreeHost(game)` (no change to
  `ThreeHost.ts`). In any other build it is a no-op that Vite removes. `main.ts` calls it once.
- `three-canvas.spec.ts` (a second Playwright project with its own `VITE_E2E=1` build):
  1. Alignment: 10 viewport resizes (including portrait and landscape phone sizes); back
     canvas rect within 1 CSS px of the Phaser canvas each time.
  2. Taps: a click on the Title's start control reaches Phaser while the planet shows.
  3. 50 Title enter/exit cycles: `renderer.info.memory` (geometries, textures) back to the
     first value; exactly one WebGL context; no "too many active WebGL contexts" console text.
  4. No WebGL2: an init script makes `getContext('webgl2')` return null; the Title still
     works in 2D with no `pageerror`.
  5. Alpha: a screenshot pixel check at a soft sprite edge over the planet shows no dark
     fringe (tolerance in the spec, explained in a comment).
- `docs/THREE-BROWSER-CHECKS.md`: what is automated, plus the manual steps for the owner:
  real iPhone 55+ fps (Safari Web Inspector), real rotation, iOS Safari alignment.

## Acceptance
- [ ] `debugProbe.test.ts` (vitest) shows the probe is a no-op without the flag and installs
  with it; it fails without the probe.
- [ ] A production `corepack pnpm build` (no flag) contains no `__tjThree` string
  (assert in the spec or the test).
- [ ] `corepack pnpm e2e` exits 0 with both projects; results with numbers are recorded in
  this ticket, not in T-0020 (T-0060 owns that file).

## Notes / DO NOT
- If a check fails, record the numbers and stop: ADR 0002 plan B is an owner call (D8).
- Run `three-disposal-reviewer` on the probe. Do not add listeners the probe never removes.
- `src/main.ts` is also in T-0098: this ticket goes first.

## Dropped 2026-11-30
Replaced by the QA runner plan T-0221..T-0227 (raw CDP, no Playwright).
