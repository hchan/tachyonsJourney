---
id: T-0054
title: Force mini-game epic (Fleming's left-hand rule)
kind: feature
status: ready
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0025, T-0081]
files: [src/game/minigames/force/**, src/core/force.ts, src/game/scenes/minigameMap.ts, src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts]
---
## Goal
Pick the force direction for a current in a magnetic field; three correct answers spin a motor.

## Acceptance
- [ ] Rule table test.

## Notes
- 2026-12-01: parent set to none (epic T-0046 dropped) and depends re-pointed: T-0080 was replaced by minigameMap/lazyScenes routing (T-0141). Stays draft.
- 2026-12-18: owner promoted it. Split: T-1528 (pure rule table in src/core/force.ts, ready) and T-1529 (scene, family, routing and chapter step; draft until the owner picks the chapter, because only ch10.redshift may be bonus-only). This ticket closes when both land. Working name "Motor push", not "Use the Force".
