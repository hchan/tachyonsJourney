---
id: T-1607
title: ch07 intro no longer says Earth is already in the right spot
kind: content
chapter: ch07
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch07-concept-first.test.ts]
---
## Goal
ch07.intro.4 says "Earth is in a lovely spot for life", then the mission asks the player to push Earth into the Goldilocks Zone. Draft for the owner (keep the speaker):
"Earth is still finding its place around the Sun. In just the right spot, water stays runny, like on Donum! How can I help?"
25 words or fewer. If another test pins the old line, STOP and report.
## Acceptance
- Fails first: a new ch07-concept-first.test.ts, copying ch11-concept-first.test.ts, checks intro.4 matches /still finding its place/i.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
