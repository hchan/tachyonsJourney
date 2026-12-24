---
id: T-1902
title: The string game's mission line covers the two tug characters at large and huge text in a 640x360 window
kind: bug
status: draft
chapter: ch12
parent: T-1883
priority: low
size: S
model: sonnet
depends: [T-1895]
files: [src/three/stages/StringStage.ts, src/three/stages/StringStage.test.ts]
---

## Goal

In `ch12.game` at 640x360 with Text size large or huge, the mission line and its backing lie over both characters' faces (about 17 px at large, 12 px at huge). Seen while building T-1895, whose rule in `StringStage` moves the pair at the largest size only. The same window at normal and largest text is clear.

## Acceptance

- [ ] A test that fails without the change.
- [ ] Before and after screenshots at 640x360 at large and huge text: neither the mission line nor any button covers a face.
- [ ] Normal and largest text look the same as before.
- [ ] Gate green.

## Notes / DO NOT

- The stage is told the window size only through `resize(width, height)`.
- DO NOT move or restyle the buttons or the shared mission line.
