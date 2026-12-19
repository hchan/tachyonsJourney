---
id: T-1598
title: ch04 explains dark lines before the barcode game
kind: content
chapter: ch04
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch04-concept-first.test.ts]
---
## Goal
ch04.barcode asks players to read dark lines in starlight, which are explained only in its hint and tip. Add two narrator lines to the beat just before ch04.barcode: "On his way out, cooler gas in the star's outer layers soaked up a few colours, leaving dark lines in his light." and "Each kind of atom leaves its own pattern of lines, like a barcode."
Draft wording for the owner. Keep every line at 25 words or fewer. New test ch04-concept-first.test.ts checks that the concept appears in plain words in a story line, fact or the game's own `intro` shown no later than the game step (read `steps` order). If the target beat actually comes after the game in `steps`, or another test pins the edited text, STOP and report.
## Acceptance
- Fails first: the new test fails on today's chapter.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
