---
id: T-0908
title: glossary "Cosmic microwave background" meaning says "The oldest light we can see" (draft for owner)
kind: content
status: ready
chapter: ch10
parent: T-0900
priority: medium
size: S
model: sonnet
depends: [T-0900]
files: [src/story/glossary.ts, src/story/glossary.test.ts]
---
## Goal
T-0900 item 4 left the glossary alone because `src/story/glossary.test.ts:139` asserts the old text and was outside T-0900's files. Change the meaning in `glossary.ts` (~:133) from "The oldest light, now stretched to microwaves." to "The oldest light we can see, now stretched to microwaves." and update the test to match. Draft for owner.
## Acceptance
- [ ] `corepack pnpm gate` exits 0.
