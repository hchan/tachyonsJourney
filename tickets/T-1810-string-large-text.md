---
id: T-1810
title: The string game note stays clear of the mission line at the largest text size
kind: bug
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/string/StringGame.ts, src/game/minigames/string/StringGame.test.ts, tools/qa/suites/textmax.ts]
---
## Goal
Found by `corepack pnpm qa textmax --local` (T-1801), Text size largest.

In `ch12.game`, at 1280x720, as it opens, the mission line is printed over the first line of the note ("A cosmic string would be a thread of energy, ...").

## Acceptance
- [ ] At largest text, 1280x720 and 1024x768, the note starts below the mission line, checked by screenshot.
- [ ] A test that fails without the change.
- [ ] The entry for this ticket is removed from `KNOWN` in `tools/qa/suites/textmax.ts` and `qa textmax --local` passes for this game.
- [ ] Gate green.
