---
id: T-1628
title: Do not label the hint-only panel as a miss
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
The attempt panel's `aria-label` is fixed at `KIND_LINE` ("Nearly! Have another go."). When the child only asked for a hint (`update(..., asked=true)` with no retry) the text is hidden but the label still says it, which wrongly suggests a miss.

In `update`, set the label to "Hint" when `asked` and there is no retry, and back to `KIND_LINE` otherwise. Check `kindWords.contract.test.ts` does not pin the label; if it does, STOP and report. Player-facing (screen reader) string: before "Nearly! Have another go." after "Hint" (hint-only case).

## Acceptance
- Fails first: `update(0, false, true)` gives an `aria-label` without "Nearly"; `update(1, false)` gives `KIND_LINE`.
- Gate green. code-reviewer runs before landing.
