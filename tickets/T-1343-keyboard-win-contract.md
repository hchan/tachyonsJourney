---
id: T-1343
title: Keyboard-only win contract for mini-games
kind: test
chapter: none
status: ready
priority: high
size: M
model: sonnet
depends: [T-1342]
files: [src/game/minigames/keyboardWin.contract.test.ts, src/game/minigames/contractIds.test.ts, docs/KEYBOARD.md, docs/ACCESSIBILITY.md]
---
## Goal
No test shows a child can win each mini-game without a pointer. Give each scene a key script plus time steps for timed games and assert it reports won. No pointer events in the test; a pointer-only stub must fail. Owner decision (you decide): where a game cannot be won by keyboard today, exempt it with a reason and file a fix, keyboard Skip still counts as the safety net.
Test first. If a real game fails the new contract, do not grow this ticket: report a T-new-* fix follow-up and mark that game as a documented exemption with the ticket id. Private-field probes are allowed through a typed cast.
