---
id: T-0779
title: Docs list the built memory tests and the unwired Redshift prototype
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md, docs/MINIGAMES.md]
---
## Goal
`docs/MINIGAMES.md:81` says Redshift Ruler is `(planned)`, but `RedshiftGame.ts` exists: an unwired prototype. `docs/THREE-BRIDGE.md:119` leaves out the Title, Ending, Planet and ChapterStage memory tests.
## Acceptance
- [ ] Line 81 says the prototype exists and that only the wiring is `(planned)`. Line 119 names the existing memory tests. `minigamesDoc.test.ts` stays green.
## Notes / DO NOT
Describe what is merged now. No player-facing wording.
