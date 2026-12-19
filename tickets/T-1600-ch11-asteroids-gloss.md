---
id: T-1600
title: ch11 glosses asteroids before the game
kind: content
chapter: ch11
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch11-concept-first.test.ts]
---
## Goal
ch11.game is about asteroids, which ch11.quest.2 names but never explains. Gloss it in that line, e.g. "asteroids, big lumps of space rock", keeping the line's meaning; report before and after.
Draft wording for the owner. Keep every line at 25 words or fewer. New test ch11-concept-first.test.ts checks that the concept appears in plain words in a story line, fact or the game's own `intro` shown no later than the game step (read `steps` order). If the target beat actually comes after the game in `steps`, or another test pins the edited text, STOP and report.
## Acceptance
- Fails first: the new test fails on today's chapter.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
