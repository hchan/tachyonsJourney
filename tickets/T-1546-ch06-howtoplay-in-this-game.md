---
id: T-1546
title: ch06 howToPlay says "In this game" and one good tap per lap
kind: content
chapter: ch06-circle-of-life
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1545]
files: [src/story/chapters/ch06-circle-of-life.ts, src/game/minigames/timing/TimingRingGame.test.ts, docs/story/CHAPTERS.md]
---
## Goal
Owner decision (2026-12-19). In real orbits a push works best at the closest point, so the game rule must not read as physics. "Three times" also read as three taps in a row. The ch06 howToPlay becomes exactly:
"In this game, Tachyon circles on an oval path. Each time he is as far out as he goes, tap or press Space; three good taps set him free!"
That is 2 sentences and names Space (howToPlay-keys-a.test.ts). Update the copy in TimingRingGame.test.ts (~l.178) and the docs/story/CHAPTERS.md ch06 row (~l.53, already stale; edit by hand).
## Acceptance
- Fails first: the test expects the new text. The howToPlay guard tests stay green. The gate is green.
