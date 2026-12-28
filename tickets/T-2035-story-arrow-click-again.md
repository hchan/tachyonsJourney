---
id: T-2035
title: The arrow under the story box takes clicks, and the box stays put behind the Menu
kind: bug
status: ready
chapter: all
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-2026]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---

## Goal

Replaces T-2032 and T-2034. T-2032 was merged and then reverted: it added a `mousedown` listener, which `src/game/minigames/pointerOnly.contract.test.ts` does not allow anywhere in `src`.

1. Bring over the two files from T-2032 (`git checkout 263d6cba084e46ae16ed9053f4d138487792b4e0 -- src/game/ui/DialogueBox.ts src/game/ui/DialogueBox.test.ts`). Nothing else has changed them on master.
2. Remove the `mousedown` listener and its handler. A press on the arrow may take the focus off the box for a moment, so the click on the arrow gives the box the focus (`preventScroll`) before it moves the story on.
3. With the Menu or another dialog open, clicks on the box and the arrow do nothing. Keys already check for this. Reproduce it in headless Chrome first; if it does not happen, say so and leave it alone.

## Acceptance

- [ ] A click on the arrow moves the story on once; a double click does the same as a double click on the box.
- [ ] After a single or double click on the arrow the focus is on the box, also when it was on the Menu button before, and Space then moves the story on once.
- [ ] While a dialog is open, clicks on the box and the arrow do nothing, and the focus stays in the dialog.
- [ ] No mouse-only or touch-only listener, and the allowlist in `pointerOnly.contract.test.ts` is unchanged.
- [ ] Tests that fail first. The double click tests from T-2032 pass unchanged; only its `mousedown` test is replaced by the focus tests.
- [ ] Every `*.contract.test.ts` under `src` passes, not only the UI ones.

## Notes / DO NOT

- The arrow stays hidden from screen readers and out of the Tab order.
- No change to the words, the layout or the look.
- Do not merge master into the old branch or revert the revert.
