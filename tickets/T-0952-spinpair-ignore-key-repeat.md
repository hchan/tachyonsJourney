---
id: T-0952
title: Holding an arrow in Spin pair gives one answer
kind: bug
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/spinpair/SpinPairGame.ts, src/game/minigames/spinpair/SpinPairGame.test.ts]
---
## Goal
Arrow handlers (SpinPairGame.ts ~292-296) call answer(dir) on every keydown including auto-repeat, so a held arrow causes a replay or a miss. Ignore events with e.repeat (pattern: StringGame.ts ~244), also after "Try it easier".
## Acceptance
- [ ] Test (fail first): one press plus two repeat presses in the same direction move progress by 1 and play no fail cue.
- [ ] `corepack pnpm gate` exits 0.
