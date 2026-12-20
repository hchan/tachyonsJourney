---
id: T-0060
title: Show the PlanetStage behind the Title and run the T-0020 browser checks
kind: spike
status: review
chapter: none
parent: none
size: S
model: opus
depends: [T-0020]
files: [tickets/T-0060-planet-behind-title.md, tickets/T-0020-three-spike.md]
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

## Builder note (2026-11-30)
- The wiring in Goal already exists: T-0022 landed it in `src/game/scenes/TitleScene.ts` (`mountBackdrop`: `webgl2Available`, `getThreeHost`, `mountForScene`, 2D stars on failure). No code change was needed, so `files:` now lists only tickets.
- A builder cannot run the browser checklist in T-0020 (alignment, taps, iPhone fps, alpha, 50 cycles, no-WebGL2). The second Acceptance item stays open for a person; T-0020's Results are unchanged. Status `review` covers the wiring check and the build chunk check only.
- Live reduced-motion wiring (settings change -> `PlanetStage.setReducedMotion`) needs `TitleScene.ts`, which is outside this ticket's files. Filed as T-new-title-live-reduced-motion.

## Browser checks (main session, 2026-12-20)
Headless laptop QA (matrix, context-loss, and playthrough with 50 Title cycles) passed. Numbers are in T-0020 "Headless results". Docs and the ADR follow in T-1681; this ticket closes once T-1681 lands.
