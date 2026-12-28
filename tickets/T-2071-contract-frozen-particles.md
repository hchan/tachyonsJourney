---
id: T-2071
title: The reduced-motion contract cannot tell whether stopped particles still move
kind: test
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-2060]
files: [src/game/scenes/setpieces/reducedMotion.contract.test.ts]
---
## Goal
`reducedMotion.contract.test.ts` counts a particle emitter as not running once `stop()` or `destroy()` is called. In Phaser, `stop()` only ends emission: particles already out keep moving. On a one-off `explode` burst it changes nothing. A setpiece that only calls `stop()` when reduced motion is turned on passes while its particles drift on.

## Acceptance
- [ ] An emitter that is stopped but not frozen (`timeScale` 0 or paused) and not killed or destroyed counts as still running.
- [ ] A broken stub that only calls `stop()` fails the check.
- [ ] `BigBangScene` still passes: it stops and freezes its sparks, then fades and destroys them.

## Notes / DO NOT
- Do not weaken the rule for emitters made while reduced motion is already on.
