---
id: T-0443
title: Ending path logic (pick, found list, rewind)
kind: feature
status: ready
chapter: ch12
parent: T-0441
size: S
model: sonnet
priority: high
depends: [T-0442]
files: [src/core/endingPath.ts, src/core/endingPath.test.ts]
---

## Goal

Pure logic in `src/core` (no phaser, three or DOM).

- `pick(question, option)` gives the next step.
- `addFound(list, id)` and `sanitiseFound(raw)`: no duplicates, in `ENDING_IDS` order.
- `foundSummary`, for example "2 of 5".
- `rewindTo(save, chapterId, stepIndex)` clears `ending`.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first, then pass
- [ ] `corepack pnpm gate` exits 0
- [ ] code-reviewer passes
