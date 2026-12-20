---
id: T-1643
title: Test that the opening card does not block its own focus
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
The T-1639 tests use a fake `querySelector` that returns the other dialog for any selector containing `aria-modal`. Nothing proves the `:not(.chapter-opening)` part of `OTHER_MODAL` (ChapterOpeningCard.ts line 14). Make the fake honour that exclusion, or add a case with only the card in the page.

## Acceptance
- Fails first: locally drop `:not(.chapter-opening)` from the selector, show a test goes red (the card would match itself and never take focus), then restore it. Do not commit the change. Only the test file changes. Gate green.
