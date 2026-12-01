---
id: T-0081
title: Shared kind attempt panel (hint, retry, skip after 2 fails)
kind: feature
status: draft
chapter: all
parent: T-0046
size: S
model: sonnet
depends: [T-0025]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts]
---
## Goal
Every mini-game shows the same kind panel after a miss, so the kid-safety rules look and behave the same in every chapter.

- Pure `panelState(failedAttempts, finished)` returns `{ showHint, showRetry, showSkip }`: hint and retry from the first fail, skip from the second (use `skipOffered` from `core/contracts`), all hidden once finished.
- `buildAttemptPanel(doc, spec, handlers)` builds DOM text (not canvas): a short kind line ("Nearly! Have another go."), `spec.hint`, a Retry button and a Skip button ("Skip for now"). No red, no "fail" or "lose" wording.
- `MiniGameScene` gets a protected `missed()` helper: it calls `fail()`, then shows the panel through `trackDom`, wired to `retry()` and `skip()`. Focus moves to Retry.

## Acceptance
- [ ] Tests for `panelState` at 0, 1, 2 and 3 fails and when finished, plus a DOM test with a fake document (the same style as `MiniGameScene.test.ts`). They fail before the change.
- [ ] `corepack pnpm gate` passes.

## Notes / DO NOT
- Game tickets T-0047..T-0053, T-0082..T-0085 call `missed()`; none of them builds its own retry or skip UI.
