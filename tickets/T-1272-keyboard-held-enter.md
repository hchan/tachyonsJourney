---
id: T-1272
title: KEYBOARD.md ratio-mixer row mentions held Enter on a focused button
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/KEYBOARD.md]
---
## Goal
docs-reviewer on T-1271: heldKey.contract.test.ts ALLOWED_HELD lets Enter on a focused + or - button in the ratio mixer step again while held (focusedOnly). The ratio-mixer row says Enter is "mix (once per press)" and the note under the table says Enter is ignored when a game button has focus; neither mentions it. Add one clause (as the zone band row does). Confirm against the scene source first; docs describe only what exists. Never push.
