---
id: T-1292
title: Speaker ids checked in all 12 chapters
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/speakersCoverage.test.ts]
---
## Goal
New test: every line speaker in every chapter is narrator or a known speaker id, so speakerName() never invents a name. Read the known set from src/game/ui/speakers.ts exports if available; otherwise keep a local list and note the drift risk in a comment. No non-test changes. A planted typo fails.
