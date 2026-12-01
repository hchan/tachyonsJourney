---
id: T-0130
title: Mini-games use the shared attempt panel (hint, Retry, Skip after 2 fails)
kind: task
status: draft
chapter: all
parent: T-0070
size: M
model: sonnet
depends: [T-0079]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/colourpick/ColourPickGame.ts, src/game/minigames/ratio/RatioMixerGame.ts]
---
## Goal
Found by T-0079: `MiniGameScene.missed()` builds the shared panel (hint, Retry, Skip from the second miss), but no mini-game calls it. They call `fail()` directly and each shows its own, differing, UI (RatioMixerGame calls `fail()` and shows nothing visible from the base). Move each to `missed()` or prove with a per-game test that a hint, Retry and (after 2 fails) Skip are reachable. Fusion is out of scope unless it shares the base.
