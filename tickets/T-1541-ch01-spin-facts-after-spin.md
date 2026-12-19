---
id: T-1541
title: Ch01 shows the three spin facts after the spin game, not 8 cards after the Big Bang
kind: code
chapter: ch01-she-said-yes
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch01-ch02-outro.test.ts, src/story/chapters/chapters-1-4.test.ts, tools/qa/suites/perf.ts, docs/PERFORMANCE.md]
---
## Goal
Owner decision (2026-12-19): move `ch01.fact.entangled`, `ch01.fact.no-signal` and `ch01.fact.inside` out of the 8-card facts step after `ch01.bang` into a new `{ kind: 'facts' }` step straight after `{ kind: 'minigame', miniGameId: 'ch01.spin' }`. The step after the Big Bang keeps the other 5 in their order. No text changes. Also rename the `ch01.bang` beat's line id `ch01.spin.4` to `ch01.bang.1` if nothing else references it (grep src, tools, docs); if something does, leave it and report.
## Acceptance
- Fails first: a data test that the first facts step comes straight after the ch01.spin mini-game and holds exactly those 3 ids, and the post-bang facts step holds the other 5.
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
