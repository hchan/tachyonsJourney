---
id: T-1799
title: The force game buttons stay in view at the largest sizes
kind: bug
status: ready
chapter: ch09
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
From T-1789. The bottom panel now stops below the wire and scrolls. At the largest text size with 200% zoom, and at the largest text size at 1920 wide, the six direction buttons start partly or wholly below the fold. The first button holds focus while out of view, and after a wrong push the panel scrolls to the hint, away from the buttons. Keys 1 to 6, Tab and scrolling still reach them.

- Keep the six buttons in view (for example pinned at the bottom of the panel) while the question and hint scroll above them.
- The Privacy link sits over the bottom-right corner of the panel at large sizes. Check that no button or scrollbar end is hidden under it.

## Acceptance
- [ ] Headless screenshots at largest text with 200% zoom show a focused button and the question or hint together.
- [ ] A test that fails without the change.
