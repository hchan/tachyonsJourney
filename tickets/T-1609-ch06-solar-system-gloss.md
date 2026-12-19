---
id: T-1609
title: ch06 explains "solar system"
kind: content
chapter: ch06
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/chapters/ch06-concept-first.test.ts]
---
## Goal
ch06.donum.5 is the first use of "solar system", with no gloss. Draft for the owner:
"Inspired by Garry's dream, Tachyon stayed in this solar system, a star and its planets, for about 3 billion years. He watched life on Donum grow."
25 words or fewer. If another test pins the old line, STOP and report.
## Acceptance
- Fails first: a new ch06-concept-first.test.ts, copying ch11-concept-first.test.ts, checks /solar system, a star and its planets/i.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
