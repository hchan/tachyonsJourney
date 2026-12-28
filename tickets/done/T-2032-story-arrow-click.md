---
id: T-2032
title: Clicking the small arrow under the story box moves the story on
kind: bug
status: dropped
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2026]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---

## Goal

T-2026 added a small arrow under the story box while more words are below. It looks like a button, but a click on it does
nothing (found by reading the code in the T-2026 review). A click on it should do the same as a click on the box.

## Acceptance

- [ ] A real click on the arrow at 480x270 and 640x360 with the largest text shows the next words, like a click on the box.
- [ ] One click moves on once, and the mouse pointer matches the one on the box.
- [ ] The arrow stays hidden from screen readers and out of the Tab order, and the keyboard focus stays on the box.
- [ ] The listener is removed in `destroy()`. A test fails without the change.

## Notes / DO NOT

- The T-2026 test that expects no pointer events on the arrow changes with this ticket; keep its other checks.
- Do not change the arrow's look or place, the story words or the box height.

## Dropped

Merged as b2f2362b and reverted as 07989fb1: its `mousedown` listener failed `src/game/minigames/pointerOnly.contract.test.ts`. T-2035 replaces it.
