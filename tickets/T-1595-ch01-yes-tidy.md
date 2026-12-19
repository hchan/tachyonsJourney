---
id: T-1595
title: Tidy the ch01 YES beat after T-1593
kind: content
chapter: ch01
status: ready
priority: low
size: XS
model: sonnet
parent: none
depends: [T-1593]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/lint-allow/ch11-12.ts]
---
## Goal
- `ch01.spin.2b` (narrator): change "She thinks it over for a moment. Then her face lights up." to "She thinks for a moment. Then her face lights up." (tone review nit, reads better aloud).
- In src/story/lint-allow/ch11-12.ts, the comment "deliberate echo of ch01.spin.2 (T-1587)" now points at the wrong line; change it to "deliberate echo of ch01.spin.2c (T-1587)".
If a test quotes the old spin.2b text, STOP and report.
## Acceptance
- No behaviour change beyond the line text; gate green.
