---
id: T-0486
title: Ch01 and ch02 payoff beats
kind: content
status: ready
chapter: none
parent: T-0466
priority: high
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch01-ch02-outro.test.ts]
---
## Goal
ch01 ends on `ch01.game` and ch02 ends on its facts, so neither closes the story. Add one short story beat as the last step of each chapter. Each beat pays off the mission and hands over to the next chapter, following README.md, and follows the pattern T-0467 used. Use ages 9-13 voice and no new lint-allow entries. Any science claim must carry a tag.
## Acceptance
- [ ] The new test fails first, then passes: the last step of each chapter is a `story` step whose beat exists.
- [ ] `corepack pnpm gate` exits 0, including the walkthrough and progression tests.
- [ ] The main session runs science-fact-checker and dialogue-tone-editor afterwards.
