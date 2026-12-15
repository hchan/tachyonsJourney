---
id: T-1342
title: Reduced-motion contract for per-frame mini-game motion
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/frameMotion.contract.test.ts, src/game/minigames/contractIds.test.ts, docs/MINIGAMES.md]
---
## Goal
reducedMotion.contract.test.ts only checks tweens, so per-frame motion (dodge, platformer, string, zone, timing, fusion) is unchecked. New test steps update() with reduced motion on, and after a live changedata-reducedMotion flip, and asserts each game decorative value (one probe per game) stays still. Every scene in MINIGAME_SCENES gets a row or a reasoned exemption; contractIds.test.ts checks the list. A stub with a wobble that ignores reduced motion must fail.
Test first. If a real game fails the new contract, do not grow this ticket: report a T-new-* fix follow-up and mark that game as a documented exemption with the ticket id. Private-field probes are allowed through a typed cast.
