---
id: T-0050
title: Kit: PlatformerKit (ch3 gamma escape, ch8 Molly)
kind: feature
status: done
chapter: ch03
parent: T-0046
size: M
model: sonnet
depends: [T-0250, T-0085, T-0255]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
Jump through moving platform gaps with forgiving physics; sideways variant for Molly and the acorn.

## Acceptance
- [ ] Playtest on touch and keyboard.

## Plan notes (2026-11-30, supersedes conflicting text above)
PlatformerGame scene draws any level with Graphics; keyboard and tap/Space; every second fall calls missed() (pending owner answer: falls may instead only respawn); goal calls win(); text from spec; reduced motion = no camera sway. Use the T-0255 scene harness for tests. Mini-games report via MiniGameScene (win/missed/fail), never the Director; nobody loses; time-based motion; teardown on shutdown, restart twice safe. Acceptance: 2 falls show hint, 4 show Skip, goal reports won, shutdown leaves no listeners.

Done by T-0050 (97318f4, 8492a73); ch03 and ch08 use it in src/game/scenes/minigameMap.ts.
