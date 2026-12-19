---
id: T-1608
title: ch08 explains "evolution" and "species"
kind: content
chapter: ch08
status: ready
priority: normal
size: XS
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch08-concept-first.test.ts]
---
## Goal
Draft for the owner:
- ch08.fact.help body: "Evolution is how living things slowly change over many generations. It happens by itself. Tachyon lending a hand is only part of the story."
- ch08.fact.sapiens body: "Humans are mammals. Our species, our kind of living thing, is called Homo sapiens. It first appeared roughly 300,000 years ago."
Fact bodies 35 words or fewer. Keep tags. If another test pins the old text, STOP and report.
## Acceptance
- Fails first: a new ch08-concept-first.test.ts, copying ch11-concept-first.test.ts, checks /Evolution is how living things/i and /species, our kind of living thing/i.
- Gate green. science-fact-checker and dialogue-tone-editor run before landing.
