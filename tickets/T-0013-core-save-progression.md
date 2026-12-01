---
id: T-0013
title: Core save and progression (pure, injectable storage)
kind: feature
status: ready
chapter: all
parent: none
size: M
model: sonnet
depends: [T-0006]
files: [src/core/save.ts, src/core/progression.ts, src/core/save.test.ts, src/core/progression.test.ts]
---
## Goal
Versioned localStorage-shaped save with an injected StorageLike, corrupt-data fallback, migration fixture test; progression.next(registry, save, result) returns the next step or the ending. Never blocks the player.

## Acceptance
- [ ] Tests cover fresh start, resume mid-chapter, corrupt data, and walking every chapter to an ending.
