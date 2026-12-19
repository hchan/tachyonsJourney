---
id: T-1525
title: High contrast for the string and ratio mixer games
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal
Follow-up to T-1524: the high-contrast setting (`data-high-contrast="true"` on `<html>`) is honoured by Dodge, TimingRing and ZoneBand but not by these two games.
- StringGame (~l.188-213): the string glow draws at 0.25 and 0.9 alpha in `0x88ddff`; unreached beads are `0x8a8aa8`; the progress track is white at 0.2 alpha.
- RatioMixerGame (~l.263): the base ring is `0x6688aa` at 0.6 alpha; the fill circle is at 0.85 alpha.
Read the attribute once when the game starts (the pattern in `ZoneBandGame.ts` ~l.90). When on: the thin string line, base ring and progress track are white at alpha 1 and at least 3 px; unreached beads get a 3 px white outline; the ratio fill is alpha 1. Off: unchanged. No shared helper (MiniGameScene.ts is out of scope).
## Acceptance
- Fails first: with a mocked `document.documentElement` returning `'true'` (pattern in `ZoneBandGame.test.ts` ~l.543), the recorded lineStyle/fillStyle calls for those draws have alpha 1 and width at least 3; with it off, today's values hold.
- Fails-first proof via a mutated copy under ~/.scratch, never in place. No new listeners, timers or textures.
