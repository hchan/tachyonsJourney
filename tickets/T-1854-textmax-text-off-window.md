---
id: T-1854
title: The large-text QA suite catches words off the window and controls covering each other
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts]
---
## Goal
`textmax` checks that controls can be reached, but not that words can: text outside the window passes unnoticed. It also skips a control covering another control, and counts the sound caption only if one happens to be showing. Catch all three.

## Acceptance
- [ ] Unit tests that fail first, one per rule: text that cannot be scrolled into view, a control over a control, and the longest sound caption over words.
- [ ] A unit test that text which can be scrolled into view passes.
- [ ] `corepack pnpm qa textmax --local` is green. Each real fault it finds has a `T-new-*` ticket and one narrow `KNOWN` entry naming it.
- [ ] Gate green.

## Notes / DO NOT
- Apply the existing `reachable()` rule to text. In `COLLECT`, show the longest caption briefly, measure, then put it back as it was.
- Keep the scroll, sticky, parent/child and `underPanel` exemptions. Skip text inside controls and text deliberately hidden far off screen.
- DO NOT edit anything under `src/`, and DO NOT hide a fault behind a broad `KNOWN` pattern.
