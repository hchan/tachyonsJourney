---
id: T-0272
title: Photosensitivity guard test
kind: test
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/photosensitivity.test.ts]
---

## Goal
Read-only scan of src/game/** that bans camera .flash( / .shake( and short-repeat alpha tweens unless listed in an allowlist that names the canFlash or reduced-motion reason. If TimingRingGame.flash() (about line 121) is a real problem, allowlist it with a note and file tickets/T-new-*.md; do not edit mini-game files.

## Acceptance
- [ ] A violating fixture string turns it red; the real repo is green.
- [ ] Gate green.
