---
id: T-1925
title: The Skip button's focus ring reaches 1px under the Privacy link at 640x360
kind: bug
status: dropped
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1922]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
Measured while building T-1922, the same before and after that change. At 640x360 with Text size
largest and three buttons on the miss panel, the button row is lifted to 4px above the Privacy
link. A focus ring reaches 5px past its button, so the ring of "Skip for now" would run 1px under
the link. The button itself is clear.

## Acceptance
- [ ] The lifted row leaves at least 5px between a button and the link. A test that fails without the change.

## Notes / DO NOT
- DO NOT change any wording.
- Found from rectangles. Skip was not focused in a screenshot.

## Dropped

2026-12-24, main session: folded into T-1924, which changes the same file.
