---
id: T-1063
title: Ratio mixer calls a NaN mix balanced
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/ratio.ts, src/core/ratio.test.ts]
---
## Goal
judge({matter:NaN,energy:NaN}) returns 'balanced'; clampTokens(NaN) is NaN, lean is NaN, einsteinMood returns 'content'. Fix so NaN input gives judge 'empty', clampTokens 0, lean 0, einsteinMood 'puzzled'. Fails first on those cases.
