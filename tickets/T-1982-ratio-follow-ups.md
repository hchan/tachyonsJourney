---
id: T-1982
title: Ratio mixer test gaps and refit when the hint toggles
kind: bug
status: draft
chapter: ch09
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-1947]
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---

## Goal

The leak review of T-1947 found these by reading the code; none has been reproduced.

- The high contrast ring assertion (`RatioMixerGame.test.ts:742`) matches the first line of width 4. That is now the scientist's glasses, so a broken size ring would still pass.
- Opening or closing the hint does not refit the drawing. If the mood changes while the hint is open, the drawing can shrink or dim, and stay that way after the hint closes until the next message or resize.
- No ratio test checks that the pictures are gone after shutdown and two restarts.

## Acceptance

- [ ] The ring test looks only at the calls painted into `ratio-ring`, and fails if the ring is broken.
- [ ] The hint case is reproduced first. If it is real, closing the hint restores the drawing, with a test that fails without the fix.
- [ ] A test checks that the game's pictures are removed after shutdown, across two restarts.

## Notes / DO NOT

- The hint toggle lives in `src/game/minigames/MiniGameScene.ts`, which every game shares. If the fix needs that file, stop and report so the ticket can be widened.
- DO NOT change rules, wording or focus order.
