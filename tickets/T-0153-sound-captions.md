---
id: T-0153
title: DOM captions for cue sounds
kind: feature
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0152]
files: [src/game/ui/SoundCaption.ts, src/game/ui/SoundCaption.test.ts, src/game/audio/connectSynth.ts]
---
## Goal
A role=status DOM line shows a caption such as '(a deep, soft boom)' per onCue event, then fades (reduced motion: no fade). Uses text-size and high-contrast CSS. Max one caption per second; newer replaces older.

## Acceptance
- [ ] Tests: cue adds caption; destroy removes node and listener; rate limit holds.
- [ ] DOM text only; a11y-ux-reviewer clean.
