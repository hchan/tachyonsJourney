---
id: T-1439
title: Chapter pad frequencies are checked against the audio limits
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/audio/pads.test.ts]
---
## Goal
The pads test checks keys, gain and unique ids but not frequencies. Add a check that every `CHAPTER_PADS[id].freqs` is non-empty, ascending, finite, above 20 Hz and at or under `HARMONIC_CEILING_HZ`. Data guard: expected green today. Prove it works by temporarily adding a 0 Hz entry and confirming it fails, then remove it.
