---
id: T-1337
title: land test strength and root skip, ending test indent
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/land.test.ts, src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
Review follow-ups: (1) land.test.ts ~117-131 claims last-green untouched but never had one; write a last-green and a frozen before landing and assert both byte-identical after. (2) the chmod 000 test ~133-147 must skip when process.getuid?.() === 0. (3) EndingChoiceScene.test.ts lines ~126, 156, 268: re-indent the inserted registry = noReg() lines (prettier). No source changes.
