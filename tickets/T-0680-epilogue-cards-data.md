---
id: T-0680
title: Pick which epilogue cards to show after an ending
kind: feature
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/story/epilogueCards.ts, src/story/epilogueCards.test.ts]
---
## Goal
Part of T-0055, phase 2. Add a pure function `epilogueCards(current: unknown, found: readonly EndingId[])`. It returns the other four endings in `ENDING_IDS` order. Each card has `{ id, title, tag, note, found: boolean }`, taken from `ENDINGS`.

- The function only uses the existing text in `ENDINGS`. It does not add or change any story text.
- Story lines are left out on purpose, so a card does not spoil an ending the child has not found yet.
- An unknown or missing `current` counts as the canonical ending.
- No `phaser`, `three` or DOM imports. Use local types only: do not touch `src/story/types.ts`.

Rules for this ticket: tests are written first and must fail before the code exists. Do NOT run Prettier outside these files.
## Acceptance
- [ ] Tests fail first, then pass. For each of the five ids there are 4 cards, the current ending is never one of them, `found` matches the list, and junk input falls back to the canonical ending.
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
- Do not edit `src/story/endings.ts`. The ending texts await owner review.
