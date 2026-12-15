---
id: T-1070
title: Fix NaN and Infinity holes in src/core pure functions found by T-1069
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1069]
files: [src/core/stringPath.ts, src/core/timingRing.ts, src/core/orbit.ts, src/core/dodge.ts, src/core/redshift.ts, src/core/nanAudit.test.ts]
---
## Goal
src/core/nanAudit.test.ts marks these as `it.fails` (known holes). Fix each, then remove its marker:
- stringPath.speedFraction(NaN) returns NaN (clamp passes NaN through).
- stringPath.beadPositions(Infinity) is not a finite, bounded array.
- timingRing.phaseAt, offsetFromFar with NaN, Infinity, -Infinity give NaN (isOnTime is safe).
- orbit.orbitOffset with NaN, Infinity, -Infinity time gives NaN.
- dodge.clamp(NaN, lo, hi) returns NaN; moveToward with NaN dt or speed returns NaN.
- redshift.shiftNm with NaN, Infinity, -Infinity returns a non-finite result.
