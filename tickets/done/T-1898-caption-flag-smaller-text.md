---
id: T-1898
title: The sound caption does not cover the flag ledge in ch03.game at the smaller text sizes
kind: bug
status: dropped
chapter: ch03
parent: none
priority: low
size: S
model: sonnet
depends: [T-1849]
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts]
---
## Goal
T-1849 moved the caption beside Menu at the largest text size only. With the longest caption it still covers part of the ch03 flag ledge, and at some sizes the flag, at:
- normal text: 640x360 (right end of the ledge);
- large text: 640x360 (ledge and flag), 900x506 (ledge);
- huge text: 640x360 and 900x506 (ledge and flag), 1024x768 (ledge).

## Acceptance
- [ ] In those six cases the longest caption covers neither the flag nor the flag ledge. Checked by screenshot.
- [ ] It stays on one line and clear of Menu, Hint, the mission line and the attempt panel.
- [ ] A test that fails without the change. Gate green.

## Notes / DO NOT
- The caption is shared by every game and story scene. DO NOT move the ledges or change any wording.

## Dropped

Folded into T-1901.
