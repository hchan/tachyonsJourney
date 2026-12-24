---
id: T-1780
title: Bonus games doc test reads only its own section
kind: test
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1765]
files: [src/game/minigames/minigamesDoc.test.ts]
---
## Goal
The "Bonus games" test in `minigamesDoc.test.ts` ends its section at `### StarKitchen`. T-1765 made that heading `## StarKitchen`, so `indexOf` returns -1 and the test searches almost to the end of the file.

- End the section at the next `\n## ` after its start, as another block in the same file does.
- Assert that both the start and the end were found, so a renamed heading fails the test.

## Acceptance
- Fails first: with only the new "end was found" assertion added, the test fails against the current end marker.
- `docs/MINIGAMES.md` does not change.
- Gate green.
