---
id: T-1528
title: Pure rule table for the motor push game (Fleming's left-hand rule)
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: T-0054
depends: []
files: [src/core/force.ts, src/core/force.test.ts]
---
## Goal
The pure core for the force mini-game (T-0054). No phaser, three or DOM (`.claude/rules/core-purity.md`).
- `type Dir = 'up' | 'down' | 'left' | 'right' | 'into' | 'out'` (into/out of the screen).
- `forceOn(current: Dir, field: Dir): Dir | null`: the direction of the push on a wire, F = I x B (Fleming's left-hand rule: First finger Field, seCond finger Current, thuMb Motion). Returns null when current and field are parallel or opposite (no push).
- `makeRound(seed: number, n: number)`: n questions `{ current, field, answer }`, each with a non-null answer, seeded with `mulberry32` from `./rng` (no Math.random), no two in a row the same.
- Use a fixed axis convention, written in a comment: right = +x, up = +y, out of the screen = +z (right-handed), so right x up = out.
## Acceptance
- Fails first: a table test over all 36 (current, field) pairs against a hand-written cross-product table, including the 12 null cases; spot checks: current right, field into the screen gives up (F = I x B: +x x -z = +y).
- makeRound is deterministic for a seed, never yields a null answer, and has no repeats in a row.
- Fails-first proof via a copy under ~/.scratch, never in place.
