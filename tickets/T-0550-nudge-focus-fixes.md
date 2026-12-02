---
id: T-0550
title: Review fixes - attempt-panel nudge focus and wording
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: [T-0526]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---

## Goal

Code and content review of T-0526 found:

1. Blocker: focus never lands on "Try it easier". `MiniGameScene.missed()` (about line 188) calls `panel.update(...)` then `this.panel.retry.focus()`, which overrides it. Remove the focus call from `update()`; add a panel method (e.g. `focusTarget(): HTMLButtonElement`) returning `easier` the first time the nudge shows and `retry` otherwise, and have `missed()` focus that.
2. Major: the "focus once" check uses `nudge.hidden`, but `retry()` calls `update(0, false)` and hides it again, so focus would jump on every later miss. Use a separate `nudgeFocused` flag inside the panel that never resets during a run.
3. Wording (science/tone review): nudge text becomes exactly "Want a gentler go? Press 'Try it easier'."

Keep the `typeof focus === 'function'` guard for the fake DOM. Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): two misses -> the easier button is focused after `missed()`; then retry, miss again -> retry is focused, easier is focused exactly once overall.
- [ ] Nudge text matches exactly and has no banned words.
- [ ] `corepack pnpm gate` exits 0.
