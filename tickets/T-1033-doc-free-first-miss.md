---
id: T-1033
title: Document the free-first-miss rule and fix the stale miss list
kind: docs
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/NO-GAME-OVER.md, docs/MINIGAMES.md, src/game/minigames/minigamesDoc.test.ts]
---
## Goal
No doc mentions the free first miss enforced by freeFirstMiss.contract.test.ts. Add a section and a per-game line; NO-GAME-OVER.md ~line 31 omits Redshift, Kitchen, Barcode, Fossils and Spin from the missed() games. Doc test must fail if a MINIGAME_SCENES scene has no line.

Verify first that the gap still exists on master; if it does not, make no commit and report that.
