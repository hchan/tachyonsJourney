---
id: T-1606
title: ch10 howToPlay names the sorting clue
kind: content
chapter: ch10
status: ready
priority: high
size: XS
model: sonnet
parent: none
depends: []
files: [docs/story/CHAPTERS.md, src/story/chapters/ch10-the-runaway-galaxies.ts, src/story/chapters/ch10-concept-first.test.ts]
---
## Goal
`ch10.game.howToPlay` says "stretching space turns far light infrared", which is too broad and doesn't say what to sort by. Draft for the owner (main session's recommended wording):
"Ingrid says: less slide towards red, or infrared, means nearer. Drag a card, or press Move left or Move right. Nearest goes left; press Check."
It must keep "Ingrid", "infrared", "Drag" and "Move left" (ch10-the-runaway-galaxies.test.ts) and fit 25 words. Leave `ch10.redshift` alone.
## Acceptance
- Fails first: a new ch10-concept-first.test.ts, copying ch11-concept-first.test.ts, checks that ch10.game.howToPlay matches /less slide towards red/i.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
