---
id: T-2075
title: Correct what docs/TESTING.md says about the castGlyph tests
kind: docs
status: dropped
chapter: none
parent: none
priority: low
size: S
model: haiku
depends: []
files: [docs/TESTING.md]
---
## Goal
`docs/TESTING.md` says `castGlyph.test.ts` records the Graphics calls as inline snapshots. The test file has no inline snapshots: it records the calls with a fake Graphics and asserts on them directly. Make the doc say what the test does.

## Acceptance
- [ ] `git grep -n -i 'inline snapshot' docs/TESTING.md` no longer describes `castGlyph.test.ts`

## Notes / DO NOT
- Docs only. Do not add snapshots to the test.

## Dropped
Moved into T-2070, which edits the same file (`docs/TESTING.md`).
