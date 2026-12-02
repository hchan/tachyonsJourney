---
id: T-0945
title: Ratio and Star Kitchen messages start below the mission line and Hint button
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: M
model: sonnet
depends: [T-0937]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts, src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
The message line in `RatioMixerGame.ts` (~257) and `StarKitchenGame.ts` (~236) sits at a fixed `top:12px`, full stage width, so wrapped text overlaps the mission line (`MISSION_TOP` 3rem, `MiniGameScene.ts` ~89/217) and the shared Hint button (right, `top:3.25rem`, `MiniGameScene.ts` ~160). Position both messages at `MISSION_CLEAR` as `PlatformerGame.ts` (~194) already does. Style only; no wording changes.
## Acceptance
- [ ] Test (fail first): in both games the message element's `top` uses `MISSION_CLEAR`, not `12px`.
- [ ] `corepack pnpm gate` exits 0.
## Notes
Do not edit MiniGameScene.ts. Main session runs three-disposal-reviewer.
