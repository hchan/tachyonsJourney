---
id: T-1527
title: String game progress bar readable in high contrast
kind: code
chapter: none
status: ready
priority: low
size: XS
model: sonnet
depends: [T-1525]
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts]
---
## Goal
T-1525 made the string game's progress track solid white in high contrast (`fillStyle(0xffffff, hc ? 1 : 0.2)`, end of `draw()`), and the progress fill `0x66ffcc` is drawn over it. Mint on white is hard to tell apart, so the bar's progress is hard to read.
In high contrast: draw the empty track black (or leave it unfilled) with a 2 px white outline at alpha 1 (strokeRect), and keep the fill opaque inside it, so filled and empty differ clearly. Off: unchanged (white 0.2 track, mint fill).
## Acceptance
- Fails first: with the mocked `document.documentElement` returning `'true'` (as in the T-1525 test), no fillRect for the track uses colour 0xffffff at alpha 1, and a strokeRect with lineStyle width 2 or more, white, alpha 1 is recorded for the track; off, today's calls hold.
- Fails-first proof via a copy under ~/.scratch, never in place. No new listeners, timers or textures.
