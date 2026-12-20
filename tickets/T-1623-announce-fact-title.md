---
id: T-1623
title: Read the new fact title aloud when the fact card changes
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts, src/game/ui/FactCardView.ts]
---
## Goal
On the fact screen (`ResultScene.ts` ~139-165), pressing Next swaps the card and returns focus to the same Next button. Only the live "Fact n of m" line (`pos`) is announced, so a screen-reader user never hears the new card's title. The end-of-chapter recap card also appears silently. T-1095 chose the quieter option; this follow-up (owner rule 2026-12-19, go Recommended) announces the title only, not the body.

Put the card title into the announced live line without changing what sighted players see: for example a visually hidden span inside `pos` holding ": <title>" (use the project's existing visually-hidden class or style if there is one; grep for it). On the last card, when the recap card appears, also include its heading once. Do not add a second live region.

## Acceptance
- Fails first: a ResultScene test clicks Next and expects the live line's text content to include the second card's title; on the last facts step it includes the recap heading.
- The visible "Fact n of m" text is unchanged; the scene still has exactly one `aria-live` element.
- Shutdown still removes every node (existing teardown tests pass).
- Gate green. code-reviewer runs before landing.
