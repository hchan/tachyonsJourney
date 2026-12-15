---
id: T-1294
title: Export known speaker ids from speakers.ts
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/speakers.ts, src/game/ui/speakersCoverage.test.ts]
---
## Goal
Export a KNOWN_SPEAKER_IDS list (or the NAMES keys) from speakers.ts so speakersCoverage.test.ts imports it instead of keeping a local copy. No behaviour change to speakerName(). Keep the check that fails on a planted typo.
