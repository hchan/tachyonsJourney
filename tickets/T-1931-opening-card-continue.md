---
id: T-1931
title: The chapter opening card shows all of Continue at 480x270 with the largest text
kind: bug
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts]
---

## Goal

Seen while building T-1927, in headless Chrome, the same before and after that change: at the start of chapter 2 at 480x270 with Text size largest, the opening card is scrolled so that Continue has the focus, but most of the button is below the card's visible part and its word is cut off.

A likely cause, not checked: the cosmic calendar line is added after the button took the focus, which pushes the button down, and nothing scrolls again.

## Acceptance

- [ ] At 480x270, Text size largest, all of the focused Continue button shows inside the opening card.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
