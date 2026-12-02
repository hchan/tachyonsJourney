---
id: T-0830
title: AUDIO.md - string notes are now played by StringGame
kind: docs
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [docs/AUDIO.md, src/core/audio/audioDoc.test.ts]
---
## Goal
AUDIO.md (around line 33) says "No scene emits them yet (planned)". StringGame now plays a note at each bead (T-0751). Describe what exists.
## Acceptance
- [ ] `grep -n "No scene emits" docs/AUDIO.md` prints nothing.
- [ ] `corepack pnpm gate` exits 0.
