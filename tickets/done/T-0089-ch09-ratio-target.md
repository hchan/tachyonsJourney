---
id: T-0089
title: Settle the ch09 mixer target (5 : 14 in data vs about 2 : 5 in T-0052)
kind: content
status: done
chapter: ch09
parent: T-0046
size: S
model: opus
depends: [T-0143, T-0144]
files: [src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch05-ch09.test.ts]
---
## Goal
`ch09` data tells the child to mix "a 5 : 14 ratio of gravity to expansion" (fact `ch09.fact.ratio`, tagged `what-if`), while T-0052 says "about 2:5 (accept 5:14 to 5:12)". A builder cannot pick one. Ask the owner, then make the data say one target and one tolerance a child can read (for example "about 5 parts gravity to 14 parts expansion; close is fine"), and keep the fact card honest that it is a game rule.

## Acceptance
- [ ] Owner's choice recorded here.
- [ ] A test in `ch05-ch09.test.ts` pins the target wording in `howToPlay` and the fact; fails before the change. `corepack pnpm gate` passes.
- [ ] `science-fact-checker` run on the change.

## Notes / DO NOT
- T-0052 reads the target from this decision; it waits for this ticket.

## Owner decision (2026-12-01)
Choice: 2 : 5 dark matter to dark energy, the target already in ch09 data since T-0306. What remains is the acceptance test pinning `howToPlay` and the `ch09.fact.ratio-game` wording. Depends on T-0143 and T-0144 because they share files.

Resolved: T-0387 (merge 3c4f5db) pinned the 2 : 5 `howToPlay` and removed `ch09.fact.ratio-game`.
