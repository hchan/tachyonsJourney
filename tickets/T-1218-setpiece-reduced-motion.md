---
id: T-1218
title: Setpiece scenes: reduced-motion contract
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/reducedMotion.contract.test.ts]
---
## Goal
Mini-games have a reduced-motion contract, setpieces only hand-written tests. Read the setpiece folder at test time and require each scene to make no movement tweens when reduced motion is on, and to stop tweens when the setting turns on mid-scene. Reuse the mini-game harness. Red first: a made-up setpiece in the list must fail. If the harness cannot drive setpiece scenes, do not weaken the check: report and file the gap as a follow-up.
