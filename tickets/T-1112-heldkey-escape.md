---
id: T-1112
title: Test: held-key contract covers every key in the KEYBOARD.md table
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/heldKey.contract.test.ts]
---
## Goal
KEYS omits Escape, which Star kitchen reads (puts a tile back). Add Escape, and a meta-test that every key in the Mini-games table of docs/KEYBOARD.md is in KEYS, reusing the table-reading approach of the T-1043 test. Acceptance: the meta-test fails today on Escape.
