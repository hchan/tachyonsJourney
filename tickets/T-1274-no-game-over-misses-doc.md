---
id: T-1274
title: NO-GAME-OVER.md misses list matches source (doc test)
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/noGameOverMisses.doc.test.ts]
---
## Goal
docs/NO-GAME-OVER.md names the games that call missed() and says StringGame and PlaceholderMiniGame never miss. Read the *Game.ts files with import.meta.glob raw and compare the set that calls this.missed( with the names in the doc sentence. Map doc names to class names in the test; do not reword the doc. Failing first: a parser test where a planted extra or removed name produces a diff.
