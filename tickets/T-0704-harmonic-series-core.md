---
id: T-0704
title: Pure harmonic-series helper for string notes
kind: feature
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/core/audio/harmonics.ts, src/core/audio/harmonics.test.ts]
---
## Goal
Add `harmonicFreqs(base: number, count: number): number[]` (`n * base`, kept under a ceiling). It also returns a `ToneLayer` per note in a soft envelope. This lets the string "answer" in harmonics later, without wiring it in yet.
## Acceptance
- [ ] Tests: 220 gives 220, 440, 660... Output is capped at 2 kHz. A count of 0 returns []. Gate exits 0.
## Notes / DO NOT
No DOM, Phaser or audio imports (src/core rule). Mini-games cannot reach SynthHost today, so wiring is a separate spike (owner question 3).
