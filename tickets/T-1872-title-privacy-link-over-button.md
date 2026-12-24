---
id: T-1872
title: The Privacy link sits over a title button in short windows at largest text
kind: bug
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, tools/qa/suites/title.ts, tools/qa/suites/title.test.ts, docs/UI-SCALE.md]
---
## Goal
Found while building T-1855. With a finished save and Text size largest, the title screen as it first appears has the fixed Privacy link (`#privacy-link`) on top of a button: the end of the word "Credits" at 900x506, the right end of "Fact book" at 640x360, and a corner of "Credits" at 960x540. Scrolling moves the button clear, so `corepack pnpm qa title` passes.

## Acceptance
- [ ] Screenshots from `corepack pnpm qa title --local` at those three sizes, largest text, before any scrolling: no title button is under the Privacy link.
- [ ] Every button can still be reached by scrolling at every size the suite runs.
- [ ] A test that fails without the change.
- [ ] Gate green.

## Notes / DO NOT
- T-1871 (merged) changed when the title buttons go into rows; check first which sizes still show the overlap.
- The title suite may gain a check for this, taken before it scrolls. Change `docs/UI-SCALE.md` only if the layout it describes changes.
- DO NOT shrink the text or the buttons below the player's chosen size.
