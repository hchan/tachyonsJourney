---
id: T-0681
title: DOM panel for the other-endings epilogue cards
kind: feature
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: [T-0680]
files: [src/game/ui/EpilogueCards.ts, src/game/ui/EpilogueCards.test.ts]
---
## Goal
Add an `EpilogueCards` class, `new EpilogueCards(parent, cards)` with `destroy()`, following the pattern of `src/game/ui/EndingsFoundList.ts`.

- Make one native `<details>`/`<summary>` element. It is collapsed by default and its heading is "Other ways the universe might end".
- Show one card per entry: the title, a tag label reused from `FactCardView`, the note, and "Found" or "Not found yet".
- All text is DOM text. There is no animation, so nothing is needed for reduced motion and nothing flashes.
- `destroy()` removes every node and listener.

Rules for this ticket: tests are written first and must fail before the code exists. Do NOT run Prettier outside these files.
## Acceptance
- [ ] jsdom tests fail first. They cover: the summary is reachable by keyboard and opens with Enter, there are 4 cards, every card has a tag, and nothing is left after `destroy()`.
- [ ] `corepack pnpm gate` exits 0. dialogue-tone-editor and code-reviewer pass.
## Notes / DO NOT
- Do not touch `src/game/ui/panels.a11y.contract.test.ts` or `ExplorePanel.ts`.
