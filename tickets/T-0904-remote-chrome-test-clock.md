---
id: T-0904
title: remote-chrome test fakes the clock again, so checks stay green after 22:30
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/remote-chrome.test.ts]
---
## Goal
`tools/qa/remote-chrome.test.ts` (~514) fakes noon with `.replace('H=$(date +%H)', 'H=12')`. T-0694 changed the guard in `tools/gpu/pc-lock.ts` (~104) to `HM=$(date +%H:%M)`, so the replace no longer matches. From 22:30 to 07:00 the test "a closed stdout reader after TJ_LOCKED kills the shims" exits 76 ("quiet hours") and every check is red (seen in land batch 101, 2026-12-01 22:30).
## Acceptance
- [ ] The test replaces the current clock line (`HM=$(date +%H:%M)` with `HM=12:00`) and asserts the replace changed the script, so a future clock change fails loudly instead of depending on the time of day.
- [ ] `node --test tools/qa/remote-chrome.test.ts` passes when run after 22:30. Running it now counts as fails-first if it is after 22:30.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not change `tools/gpu/pc-lock.ts` or the quiet-hours rule itself.
