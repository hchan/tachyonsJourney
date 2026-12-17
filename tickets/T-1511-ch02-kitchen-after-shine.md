---
id: T-1511
title: ch02: move the Star Kitchen after the shine beat and trim its tip
kind: content
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch02-lost-and-alone.test.ts]
---
## Goal
Owner chose "trim the repeats" on 2026-12-17: the kitchen step sat right after ch02.game, giving four fusion explanations in a row.
- Move `{ kind: 'minigame', miniGameId: 'ch02.kitchen' }` to after `{ kind: 'story', beatId: 'ch02.shine' }`, the last step.
- Trim the ch02.tip.star-kitchen body to the previously approved wording: "Inside stars, the centres of small atoms are squeezed together to make bigger ones. Hydrogen becomes helium first. Heavier atoms come later." (tag stays `established`).
- Fix any test that fixes the step order (find it with `git grep -n "ch02.kitchen" src`; edit it only if it is a ch02 test or in the files list, otherwise stop and report).
No other story text changes. Run science-fact-checker is not needed (wording already approved).
