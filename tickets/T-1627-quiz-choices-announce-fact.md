---
id: T-1627
title: Tell screen readers which fact a quiz choice button is about
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/RecapQuizPanel.ts, src/game/ui/RecapQuizPanel.test.ts, src/game/ui/TagQuizPanel.ts, src/game/ui/TagQuizPanel.test.ts]
---
## Goal
When a fact is shown, focus moves to the first choice button, which sits in a group that does not hold the fact (`factName`, and `factBody` in the tag quiz). Nothing links the two (no `aria-describedby`), so a screen-reader child hears only "Chapter 3: ..., button" and never the fact.

Give the fact card an id and point `aria-describedby` at it from the choices group (preferred, so it is read once, not on every Tab or arrow move). Tag quiz: title plus body. No visible change, no player-facing string change.

## Acceptance
- Fails first: after opening and after Next, the focused choice's group has an `aria-describedby` whose element text includes the current fact title (and body in the tag quiz).
- Existing tests pass. Gate green. code-reviewer runs before landing.
