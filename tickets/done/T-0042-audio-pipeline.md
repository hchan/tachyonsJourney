---
id: T-0042
title: Audio: iOS unlock on first tap, ogg + m4a, loudness, mute toggle
kind: task
status: dropped
chapter: none
parent: none
size: M
model: sonnet
depends: [T-0008]
files: [src/game/audio.ts, scripts/audio.sh]
---
## Goal
Blocked on the owner approving `brew install ffmpeg`. Format policy: ogg + m4a fallback, music about -16 LUFS, effects mono, music starts only after a gesture.

## Acceptance
- [ ] Music plays on first tap on iOS Safari; mute persists.

Dropped 2026-11-30: replaced by code-made audio, T-0150..T-0155.
