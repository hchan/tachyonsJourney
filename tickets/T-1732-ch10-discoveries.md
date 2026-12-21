---
id: T-1732
title: Link the expansion discoveries to chapter 10
kind: content
status: ready
chapter: ch10-the-runaway-galaxies
parent: none
priority: normal
size: XS
model: sonnet
depends: []
files: [src/story/discoveries.ts, src/story/discoveries.test.ts]
---
## Goal
`discoveries.ts` line 4 says chapter 10 has no linked discoveries, but the Leavitt (~69) and Lemaître-and-Hubble (~113) entries are about ch10's topic. Link them: add `ch10-the-runaway-galaxies` to their `chapterIds` and `ch10.fact.hubble` (Lemaître/Hubble) and `ch10.fact.rate` (Leavitt, distances) to their `factIds`. If an afterglow (Penzias and Wilson, 1965) entry exists, link `ch10.fact.afterglow` too. Update the line-4 comment.

## Acceptance
- [ ] Fails first: a test asserts at least one discovery links ch10 and every ch10 factId it names exists in the ch10 chapter.
- [ ] No wording changes to clue/learned. Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Data links only. science-fact-checker runs after landing.
