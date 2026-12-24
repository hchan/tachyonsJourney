---
id: T-1897
title: ACCESSIBILITY.md says where the sound caption goes at the largest text size
kind: docs
status: dropped
chapter: none
parent: none
priority: low
size: S
model: haiku
depends: [T-1849]
files: [docs/ACCESSIBILITY.md]
---
## Goal
The "Sound captions" row in `docs/ACCESSIBILITY.md` says the caption is at the top centre. Since T-1849, at the largest text size it ends beside the Menu button instead, and in frames under 450px tall its font stops short (16px in a 360px frame).

## Acceptance
- [ ] The row matches `src/game/ui/SoundCaption.ts`.

## Dropped

Folded into T-1901.
