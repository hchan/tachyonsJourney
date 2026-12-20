---
id: T-1625
title: Check and fix focus handling on the ending choice panel
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
`EndingChoicePanel.ts` is the only panel without dialog marking, Escape handling, focus trap or focus return. It may be inline scene content (then a dialog is wrong), but focus still has to be sensible: when the fate choice appears, keyboard focus must land on the panel (its heading with `tabindex="-1"`, or the first choice), and after a choice is made focus must not be left on a removed node.

First read both files and decide: inline content or dialog. If inline, do not add a focus trap; add the initial focus and make sure the choice buttons are a labelled group. If it really is a modal, follow the pattern the other dialogs use (grep `aria-modal` under `src/game/ui`). State the decision in the report.

## Acceptance
- Fails first: a test opens the choice from `EndingChoiceScene` and expects `document.activeElement` to be inside the panel; a second test chooses an option and expects focus not on a detached node.
- No player-facing string changes, unless an accessible name is missing (then report it as a deviation with the exact string).
- Shutdown removes the panel and its listeners (existing tests pass). Gate green. code-reviewer runs before landing.
