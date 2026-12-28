---
id: T-2055
title: The sound caption covers the wormhole heart in a small window with largest text
kind: bug
status: draft
chapter: ch12
parent: T-1933
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts]
---
## Goal
At 480x270 with the largest text and sound captions on, the sound caption at the top of the stage ("A soft click", "A warm, gentle chord") sits over the heart of the wormhole moment for as long as it shows. Seen while building T-2042: the story caption takes the lower part of the stage, so the heart has to sit near the top.

## Acceptance
- [ ] A test or before/after pictures at 480x270 with the largest text show the heart uncovered while a sound caption is showing.
- [ ] The sound caption stays readable and on screen.

## Notes / DO NOT
The `files` list is a first guess; scope it before marking ready.
