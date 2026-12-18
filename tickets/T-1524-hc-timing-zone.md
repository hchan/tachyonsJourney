---
id: T-1524
title: High contrast for the timing ring and zone band games
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---
## Goal
The high-contrast setting (`data-high-contrast` on `<html>`, written by `applySettings.ts`) is honoured by the DOM and by `DodgeGame.ts` (~l.84, l.187, T-0940), but not by other canvas games. TimingRingGame draws its oval at 0.6 alpha (~l.62) and a `0x6644aa` stroke on black (~l.63); ZoneBandGame draws its band at 0.5 alpha (~l.298) and frame at 0.4 (~l.333).
Read the attribute once when the game starts, as Dodge does. When on: alpha 1, stroke at least 3 px, and a light outline for the oval, centre, band and frame. Off: unchanged. Each game reads the attribute itself (no shared helper; MiniGameScene.ts is out of scope).
## Acceptance
- Fails first: with a mocked `document.documentElement` returning `'true'` (pattern in `DodgeGame.test.ts` ~l.297), the recorded lineStyle/fillStyle alpha for those draws is 1 and the width at least 3; with it off, today's values hold.
- Fails-first proof via a mutated copy under ~/.scratch, never in place. Run three-disposal-reviewer rules mentally: no new listeners or textures.
