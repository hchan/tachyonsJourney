---
id: T-0130
title: Mini-games use the shared attempt panel (hint, Retry, Skip after 2 fails)
kind: task
status: done
chapter: all
parent: T-0070
size: M
model: sonnet
depends: [T-0255]
files: [src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts]
---
## Goal
Found by T-0079: `MiniGameScene.missed()` builds the shared panel (hint, Retry, Skip from the second miss), but no mini-game calls it. They call `fail()` directly and each shows its own, differing, UI (RatioMixerGame calls `fail()` and shows nothing visible from the base). Move each to `missed()` or prove with a per-game test that a hint, Retry and (after 2 fails) Skip are reachable. Fusion is out of scope unless it shares the base.

## Plan notes (2026-11-30, supersedes conflicting text above)
Narrowed to Zone, Timing, Dodge (ColourPick and Ratio are T-0253). Remove each game's own retry/skip DOM, call missed(), put the dynamic hint in the status line; keep mountOverlay. Verify exact paths before editing. Use the T-0255 scene harness for tests. Mini-games report via MiniGameScene (win/missed/fail), never the Director; nobody loses; time-based motion; teardown on shutdown, restart twice safe. Acceptance: forced miss shows the shared panel; two misses show Skip; fail today.

Done by T-0130 (2806c23, 9e45677): Zone, Timing, Dodge call missed().
