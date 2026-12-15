---
id: T-1067
title: Ratio helpers: treat any non-finite input as empty
kind: bug
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/ratio.ts, src/core/ratio.test.ts]
---
## Goal
T-1063 review: judge({matter:Infinity,energy:Infinity}) still returns 'balanced', lean NaN, einsteinMood 'content'. Use !Number.isFinite(x) || x <= 0 style guards in judge, lean and einsteinMood while keeping single-Infinity results unchanged where sensible (clampTokens caps at 30). Add a test for lean({matter: NaN, energy: 5}). Fails first on Inf/Inf.
