---
id: T-0060
title: Show the PlanetStage behind the Title and run the T-0020 browser checks
kind: spike
status: draft
chapter: none
parent: none
size: S
model: opus
depends: [T-0020]
files: [src/game/scenes/registry.ts, tickets/T-0020-three-spike.md]
---
## Goal
T-0020 built ThreeHost, ThreeStage and PlanetStage but could not touch the Title scene, so
nothing shows the planet yet. In the Title scene's `create`, call `getThreeHost(this.game)`
and `host.mountForScene(this.events, new PlanetStage(host.three, { reducedMotion }))`,
catching a rejected host (no WebGL2) and staying 2D. Then a person runs the unverified
browser checklist in T-0020 (alignment, taps, iPhone fps, alpha, 50 cycles with
`renderer.info.memory`, no-WebGL2) and records pass/fail there.

## Acceptance
- [ ] `corepack pnpm build` shows a separate three chunk.
- [ ] Every unverified item in T-0020's Results is ticked or marked failed with numbers.

## Notes / DO NOT
- The Title file may have moved out of `registry.ts` by then (T-0019); fix `files:` first.
- Do not flip ADR 0002 to Accepted here; the main session does that on a pass.
