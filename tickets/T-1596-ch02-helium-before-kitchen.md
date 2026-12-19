---
id: T-1596
title: ch02 names helium before the kitchen game
kind: content
chapter: ch02
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch02-concept-first.test.ts]
---
## Goal
The ch02.kitchen game uses helium, but helium is only explained in the fusion fact and tip after the game. Add a narrator line to the story beat that comes just before ch02.kitchen (find it in `steps`): "When hydrogen centres join together, they make a new kind of atom called helium."
Draft wording for the owner. Keep every line at 25 words or fewer. New test ch02-concept-first.test.ts checks that the concept appears in plain words in a story line, fact or the game's own `intro` shown no later than the game step (read `steps` order). If the target beat actually comes after the game in `steps`, or another test pins the edited text, STOP and report.
## Acceptance
- Fails first: the new test fails on today's chapter.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
