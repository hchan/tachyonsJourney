---
id: T-1551
title: ch11 picks up ch10's surprise and stops repeating the push
kind: content
chapter: ch11-war-within-the-universe
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: [T-1546]
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch11-war-within-the-universe.test.ts, docs/story/CHAPTERS.md]
---
## Goal
Polish audit (2026-12-19); the owner's standing rule is to take the recommended fix.
- ch10 ends with Ingrid saying the answer "is a surprise", but ch11 intro.1 (~l.33) looks back to Einstein instead. intro.1 becomes "Ingrid was right. The answer was a surprise. A universe that grows is a universe with a story."
- intro.5 (~l.53) repeats the push explained at ~l.43. It becomes "In 1998, astronomers found the push is winning: space is stretching faster and faster. There's lots left to learn!"
- beyond.2 (~l.78-88) repeats the end of beyond.1 and the start of beyond.3. It becomes "So light from the farthest galaxies may never reach us at all. How amazing is that?"
- docs/story/CHAPTERS.md (~l.21): the ch11 mission row matches the data ("Help Tachyon reach ..."). Edit by hand.
Check the speakers and science tags of the lines you change. If intro.1 needs a different speaker, keep its current one.
## Acceptance
- Fails first: data tests for the three new lines. The CHAPTERS.md row equals the data. The gate is green.
- After landing, the main session runs science-fact-checker and dialogue-tone-editor.
