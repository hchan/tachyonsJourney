---
id: T-1159
title: Tighten the hit-target and pointer-only guard regexes
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/hitTarget.contract.test.ts, src/game/minigames/pointerOnly.contract.test.ts]
---
## Goal
Test-only, from the review of T-1156/T-1157. (1) hitTarget: the check is per file, one SIZED match passes every button and \\bHIT\\b can match a comment; count createElement('button') calls against sizing calls per file, strip comments before matching, and also flag innerHTML strings containing <button and button-making helpers. (2) pointerOnly: \\bmousedown\\b misses onmousedown/ontouchstart property handlers; use /(?:\\bon)?(mouse|touch)(down|move|up|start|end|cancel)\\b/ and keep the connectSynth touchend allowlist. Fix any real new hit by allowlisting with a reason only if verified harmless, otherwise report it. Acceptance: each tightened check goes red on a temp bad sample (show once, revert).
