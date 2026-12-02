---
id: T-0944
title: Recap card date line - cover the no-date branch and make the destroy test real
kind: test
chapter: none
parent: none
status: ready
priority: low
size: XS
model: sonnet
depends: [T-0928]
files: [src/game/ui/ChapterRecapCard.test.ts]
---
## Goal
T-0928 left two test gaps in `ChapterRecapCard.test.ts`:
1. No test covers a chapter whose calendar lookup gives null: the card must add no date `<p>`.
2. The destroy-before-resolve test waits 50 ms and checks for no `<p>`, so it also passes if the lazy import never runs. Make it prove the import resolved (for example, a non-destroyed control card in the same test that does get the `<p>`, or awaiting the same import promise) and that the destroyed card still has no `<p>`.
## Acceptance
- [ ] Removing the null guard in the card makes test 1 fail; removing the destroyed check makes test 2 fail.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Test-only change; do not edit ChapterRecapCard.ts, chapterRecap.ts or story data.
