---
id: T-1610
title: ch12 intro.2 fits every fate the player picked
kind: content
chapter: ch12
status: ready
priority: high
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch12-you-found-me.ts, src/story/chapters/ch12-concept-first.test.ts]
---
## Goal
ch12 plays the `ending-fate` choice first, then ch12.intro.2 says "In this story, dark energy had won the tug-of-war". A player who picked Crunch hears a line that contradicts their choice. Draft for the owner:
"Whichever way the universe went, Tachyon ended up far from everyone. He floated alone in the quiet, and he missed his friends."
25 words or fewer. If another test pins the old line, STOP and report.
## Acceptance
- Fails first: a new ch12-concept-first.test.ts checks intro.2 does not mention "dark energy" or "tug-of-war" and matches /whichever way the universe went/i.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
