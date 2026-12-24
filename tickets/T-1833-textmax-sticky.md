---
id: T-1833
title: qa textmax lets a sticky line move with its scroller until it pins
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1817]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts]
---
## Goal
`textmax` treats a `position:sticky` element as fixed where it sits when measured. The star kitchen message is sticky (T-1817): at scroll 0 it sits low in the game area and moves up with the tiles until it pins at the top. With the `ch02.kitchen` line taken out of `KNOWN`, the suite reports that line "under" every last-row tile it cannot scroll clear of the unpinned position (8 findings, at open, 1280x720 and 1024x768).

These are false: scrolled to the end, the message is pinned at the top and all five last-row tiles are whole, clear of it and clickable at both sizes.

Model a sticky item as scrolling with its scroller up to its pin position. This should be done before T-1814 removes the kitchen line.

## Acceptance
- [ ] A test for a sticky line above a long list: no finding for a row that the pinned line clears, and still a finding for one it really covers.
- [ ] `corepack pnpm qa textmax --local` reports nothing for `ch02.kitchen` with its `KNOWN` line removed.
- [ ] Gate green.
