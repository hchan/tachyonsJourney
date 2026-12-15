---
id: T-1057
title: toCalendar: only NaN maps to 0, Infinity clamps
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/cosmicCalendar.ts, src/core/cosmicCalendar.test.ts]
---
## Goal
T-1052 maps +Infinity to 0 (31 Dec) while 1e12 maps to the Big Bang. Make only NaN become 0 and let +-Infinity go through the existing min/max clamp: Number.isNaN(yearsAgo) ? 0 : Math.min(Math.max(yearsAgo,0),UNIVERSE_AGE_YEARS). Update the Infinity test so +Infinity equals toCalendar(UNIVERSE_AGE_YEARS) and -Infinity equals toCalendar(0). Rewrap the long doc comment line.

Acceptance: a test fails first against today's state (or a mutated copy), then passes.
