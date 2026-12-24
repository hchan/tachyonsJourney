---
id: T-1759
title: Pure standing-wave maths for the ch12 3D string
kind: feature
status: ready
chapter: ch12-you-found-me
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/stringResonance.ts, src/core/stringResonance.test.ts]
---
## Goal
First of three tickets (T-1759, T-1760, T-1761) that put a 3D string between Tachyon and Tera behind the ch12 string game. This one is pure maths: no phaser, three or DOM imports.

The shape is a standing wave, `y(u,t) = sum of A_n * env * sin(n*PI*u) * cos(2*PI*f_n*t)`, with `u` from 0 to 1 along the string.

- `harmonicCount(reachedCount)`: one more harmonic per bead reached, from 1 up to a cap of 4.
- `tugEnvelope(msSinceTug)`: rises over at least 150 ms, then fades over about 600 ms.
- `displacement(u, timeMs, harmonics, env, reduced)`: always 0 when `reduced`.
- `sampleString(out, timeMs, harmonics, env, reduced)`: fills a `Float32Array` given by the caller; allocates nothing.
- `glowLevel(progress, env)`: 0 to 1, changes slowly.

Time is always passed in, never counted per frame.

## Acceptance
- Fails first: tests written before the module.
- Both ends are 0 (within 1e-9) at any time, for every harmonic count.
- Reduced motion gives 0 everywhere.
- Every `f_n` is 2 Hz or lower.
- The envelope is 0 at t=0, reaches its peak, and is 0 again by 1 s.
- NaN and Infinity inputs give finite output.
- The core purity test stays green. Gate green.
