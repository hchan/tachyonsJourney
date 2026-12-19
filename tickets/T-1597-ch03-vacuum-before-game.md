---
id: T-1597
title: ch03 explains vacuum before the game
kind: content
chapter: ch03
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch03-concept-first.test.ts]
---
## Goal
ch03.game uses the word vacuum, but it is first defined in ch04.escape.1. Extend ch03.garry.3 (or the last ch03 line before the game) so it ends "... out into the vacuum, the empty space between the stars." Keep the rest of the line's meaning; report before and after.
Draft wording for the owner. Keep every line at 25 words or fewer. New test ch03-concept-first.test.ts checks that the concept appears in plain words in a story line, fact or the game's own `intro` shown no later than the game step (read `steps` order). If the target beat actually comes after the game in `steps`, or another test pins the edited text, STOP and report.
## Acceptance
- Fails first: the new test fails on today's chapter.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
