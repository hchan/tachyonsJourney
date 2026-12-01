---
id: T-0421
title: Spin-pair rules in core (singularity mini-game)
kind: feature
status: ready
chapter: ch01
size: S
model: sonnet
depends: []
files: [src/core/spinPair.ts, src/core/spinPair.test.ts]
---

## Goal

Owner's idea (high priority): inside the singularity, the Girl Tachyon does a sequence of spins (UP, LEFT, UP, DOWN, RIGHT ...) and the player answers. Round 1 is a straight copy. After a tip about entanglement, rounds 2-3 use the mirror rule (UP<->DOWN, LEFT<->RIGHT), like a real anti-correlated entangled pair. Pure TypeScript, no Phaser/three/DOM.

- `type Spin = 'up'|'down'|'left'|'right'`; `linkedSpin(dir, rule: 'copy'|'mirror')`.
- Seeded sequence from `src/core/rng.ts`; round lengths normal 4/7/10, gentle 3/4/5; playback ms per move normal 700, gentle 1100; each highlight at least 350 ms on plus a gap, so at most 3 highlights per second.
- Round rule: round 1 copy, rounds 2 and 3 mirror.
- Input state machine: `playing` -> `input` -> `roundWon` | `wrong` -> ... -> `won`. The first wrong move in a round is a free replay of the same sequence (not a miss); a second wrong move in that round reports `missed` (the scene then shows the attempt panel). No game over.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`.

## Acceptance

- Tests: mirror map, gentle shorter and slower than normal, at most 3 highlights per second, fixed seed gives fixed sequence, free replay then miss, three rounds give `won`.
- New tests fail first, then pass. Gate exits 0.
