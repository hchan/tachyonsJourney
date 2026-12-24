---
id: T-1847
title: Docs describe the Keep going step after a win
kind: docs
status: ready
chapter: all
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1846]
files: [docs/KEYBOARD.md, docs/ACCESSIBILITY.md, docs/NO-GAME-OVER.md, docs/ARCHITECTURE.md, docs/GAME-DESIGN.md, docs/TESTING.md]
---
## Goal
After a win a mini-game now waits for the "Keep going" button. Each of these docs describes the win flow, the keys, focus or the tests as they were before. Correct what is out of date, and say plainly that a win is saved only when the button is pressed.

## Acceptance
- [ ] No doc under `docs/` still says that a win moves on at once (list the search you ran).
- [ ] Gate green, including the doc tests.

## Notes / DO NOT
- Describe only what the code does. `docs/TESTING.md` is also edited by T-1814; do not build both at once.
