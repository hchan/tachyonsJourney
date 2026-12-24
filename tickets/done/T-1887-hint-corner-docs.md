---
id: T-1887
title: Docs say where Hint and Keep going sit in small windows
kind: docs
status: dropped
chapter: all
parent: none
priority: low
size: S
model: haiku
depends: [T-1841]
files: [docs/MINIGAMES.md, docs/ACCESSIBILITY.md, docs/KEYBOARD.md]
---
## Goal
T-1841 moves "Hint" and "Keep going" to the top-left corner, level with Menu, in windows up to 1023px wide or up to 575px tall. Three docs still say they are always at the top right: the Hint bullet in `docs/MINIGAMES.md`, the Keep going row in `docs/ACCESSIBILITY.md` and the win paragraph in `docs/KEYBOARD.md`.

Say that the top right applies to larger windows, and link to `docs/UI-SCALE.md` for the small-window rule.

## Acceptance
- [ ] No doc says the two buttons are at the top right without saying this holds only in larger windows.

## Notes / DO NOT
- Dropped: folded into T-1869.
- Docs only.
