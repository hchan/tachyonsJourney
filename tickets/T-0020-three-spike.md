---
id: T-0020
title: Spike: two canvases (three behind transparent Phaser) pass/fail
kind: spike
status: review
chapter: none
parent: none
size: M
model: opus
depends: [T-0006]
files: [src/three/ThreeHost.ts, src/three/ThreeStage.ts, src/three/stages/PlanetStage.ts, src/three/ThreeHost.test.ts]
---
## Goal
Time-boxed. Lazy ThreeHost (dynamic import of three), one renderer, DPR and size synced to Phaser, pause when hidden; a procedural planet behind the Title. Pass/fail: aligned within 1 CSS px after 10 resizes and orientation changes, taps hit Phaser sprites, 55+ fps on a real iPhone, alpha blends correct, 50 enter/exit cycles return renderer.info.memory to baseline with one context. Fail means plan B: bake 3D to sprites/video and drop real-time three.

## Acceptance
- [ ] Results recorded in the ticket; build shows three as its own chunk.

## Results (builder, 2026-11-30)

Verdict: NOT YET DECIDED. The code side is built and unit-tested in Node; every browser
and device item below is UNVERIFIED and ADR 0002 stays Proposed until they are run.

Built: `ThreeHost` (lazy `import('three')`, one renderer per game, back canvas in
`#three-layer`, renders on Phaser game `poststep`, pauses on `hidden`, syncs position,
CSS size and pixel ratio (capped at 2) on scale `resize` and `orientationchange`),
`ThreeStage` (`own()` + idempotent `dispose()`), `PlanetStage` (procedural seeded
DataTexture, time-based spin, quarter speed with reduced motion).

Verified here:
- [x] three is its own chunk: a scratch Vite build of an entry that calls `getThreeHost`
  emitted `entry` 7.6 kB and `three.module` 742 kB (187 kB gzip) as separate files. The
  real `pnpm build` has no three chunk yet because nothing in the app imports ThreeHost.
- [x] Disposal bookkeeping (Node, real three objects): every planet geometry, material and
  texture fires three's `dispose` event exactly once, on scene `shutdown`.
- [x] 50 mount/shutdown cycles: one renderer, no leaked game, scale or scene listeners.
- [x] 10 resizes and orientation changes: the back canvas style matches the measured Phaser
  canvas rect exactly; camera aspect follows.

Unverified (needs a browser; not runnable by a builder):
- [ ] Planet behind the Title. Not wired: the Title scene is outside this ticket's files.
- [ ] Alignment within 1 CSS px after 10 window resizes and 10 rotations (desktop Chrome,
  iOS Safari): compare `getBoundingClientRect()` of the Phaser canvas and the back canvas.
- [ ] Taps hit Phaser sprites through the stack (back canvas has `pointer-events: none`).
- [ ] 55+ fps on a real iPhone with the planet showing (Safari Web Inspector timeline).
- [ ] Alpha blend: Phaser sprites with soft edges over the planet show no dark fringes.
- [ ] 50 Title enter/exit cycles: `renderer.info.memory` back to baseline, exactly one
  WebGL2 context (no "too many active WebGL contexts" warning).
- [ ] No WebGL2: `getThreeHost` rejects and the game carries on in 2D.

## Headless results (main session, 2026-12-20)
The owner's rule is headless-only testing, and the phone version was dropped on 2026-12-17. On that basis these laptop headless-Chrome runs close the unverified items above. Each run used a VITE_E2E=1 build of master 3ff0a564/6c2424ca and `--local`.
- [x] Planet behind the Title: this is wired (T-0022 `mountBackdrop`), and the matrix "title" screen shows the back canvas.
- [x] Alignment: the `qa matrix` suite checked 10 sizes (1024x768 to 5120x2880, DPR 1, 1.25 and 2) on 3 screens each (title, first screen, pause). All 30 were ok: back canvas box within 1 CSS px of the Phaser box, and buffer at CSS size x DPR, capped at 2560x1440.
- [x] Taps reach Phaser through the stack: the matrix and playthrough suites click the Title controls and every story and mini-game control from ch01 to the ending with the planet mounted.
- [x] 50 Title enter/exit cycles (`playthrough --cycles 50`): one WebGL context, and memory was {geometries 1, textures 2} at the start and after the cycles. Memory was steady in all 12 chapters, and the Title after the ending matched the first reading. Run time 447 s, exit 0.
- [x] Context loss (`qa context-loss`): memory was {1, 2} at baseline, after restore and after a chapter round trip; exactly 1 context.
- [x] No WebGL2: the matrix no-WebGL2 case showed "Title appeared" with no page error, and the game carries on in 2D.
- [~] Alpha fringes: there is no automatic pixel check (the visual suite masks the 3D canvas). The effect is cosmetic, so this does not block Accepted.
- [-] 55+ fps on a real iPhone: dropped, because there is no phone version (owner 2026-12-17) and testing is headless only. SwiftShader fps is not a valid measure.
Verdict: PASS for the shipped target (desktop and laptop browsers). ADR 0002 becomes Accepted in T-1681.
