---
id: T-1003
title: Fossils: the first miss in each attempt is free
kind: feature
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
Copy the free first miss (T-0992, T-0993, T-1000..T-1002 in git log): the first wrong stack in each attempt shows the game's existing kind hint, keeps progress, leaves the retry panel closed and does not call `missed()`; the second does. Reset the free try on retry and on restart. Reuse existing text only; if the existing hint is not shown anywhere before `missed()` (see ~line 217), report that instead of inventing text. Then add Fossils to the free list in freeFirstMiss.contract.test.ts only if that is a one-line move (that file is otherwise out of scope; report it as a follow-up if not).
## Acceptance
- [ ] Test (fails first): first miss shows the hint, no panel, no `missed()`; second calls it; free try returns after retry and after restart.
- [ ] `corepack pnpm gate` exits 0.
