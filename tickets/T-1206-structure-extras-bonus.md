---
id: T-1206
title: Story structure lint: extra mini-games are reached through bonus games
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/structure.test.ts]
---
## Goal
From T-1204. Its KNOWN_PROBLEMS lists ch02.kitchen, ch04.barcode, ch08.fossils and ch10.redshift as unused, but extraMiniGames specs are launched as bonus games (src/core/bonusGames.ts, Director.ts about line 308), not by a step. Read bonusGames.ts and change the rule: each extra spec must appear in the bonus-game list (import from src/core if the story boundary allows it; otherwise pass the list in the test via the allowed path). Remove the four KNOWN_PROBLEMS entries. Red first: a fixture extra spec absent from the bonus list must be flagged.
