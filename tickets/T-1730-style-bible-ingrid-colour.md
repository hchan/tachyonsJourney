---
id: T-1730
title: Style bible - Ingrid's colour matches the game (0xe08a2e)
kind: docs
status: ready
chapter: ch10-the-runaway-galaxies
parent: none
priority: low
size: XS
model: sonnet
depends: []
files: [docs/art/STYLE-BIBLE.md]
---
## Goal
`docs/art/STYLE-BIBLE.md` (~27, ~68) lists Ingrid as `#C8501C` deep red-orange, close to the saturated-red limit. The game uses `0xe08a2e` (warm orange), which is safer. Update the bible row and the line-68 note to match the code and say why (keeps clear of large saturated red).

## Acceptance
- [ ] Fails first: `grep -n C8501C docs/art/STYLE-BIBLE.md` finds a line before, none after; `#E08A2E` appears in Ingrid's row.
- [ ] Gate: pc-secrets, test (docs tests), lint.

## Notes / DO NOT
- Docs only. Check the code value with `grep -rn e08a2e src/` before writing.
