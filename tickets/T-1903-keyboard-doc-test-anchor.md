---
id: T-1903
title: Make the keyboard doc test find the Escape row, not the first "Fact Book"
kind: test
status: draft
chapter: all
parent: none
priority: low
size: S
model: haiku
depends: [T-1893]
files: [src/game/keyboardDoc.test.ts]
---
## Goal
`src/game/keyboardDoc.test.ts` checks that the helpers catch a removed panel by replacing the first `Fact Book` in `docs/KEYBOARD.md` (line 47). That is the first match in the file, not the Escape row, so any new mention of "Fact Book" above the Escape row breaks the test. T-1893 hit this when it reworded the Tab rows. Make the test replace the name inside the Escape row only (the row `missingPanels` reads), so prose can change without breaking it.

## Acceptance
- [ ] The "helpers catch" assertion edits only the Escape row and still fails if a panel is removed from that row.
- [ ] Adding "Fact Book" to a non-Escape line of the doc does not fail the test.
- [ ] `corepack pnpm test` passes.

## Notes / DO NOT
- Test only. Do not edit `docs/KEYBOARD.md` wording to dodge the test.
