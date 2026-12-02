---
id: T-0826
title: Play bot checks memory back at Title equals the first Title reading
kind: bug
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-0810]
files: [tools/qa/helpers.ts, tools/qa/helpers.test.ts, tools/qa/suites/playthrough.ts]
---
## Goal
`ChapterMemory` only compares readings inside one chapter, so a stage that outlives its chapter is never caught. After the ending, click "Back to title", wait for Title, read `memoryOf` and compare it with the first Title baseline using a pure `titleReturnLeak(baseline, after)`. A `null` reading counts as a problem ("no reading"), not as zero; also fix `memoryLeak` treating `null` as zero.
## Acceptance
- [ ] A helpers.test.ts case fails first: geometries 3 -> 5 reports a leak; a `null` after-reading reports "no reading".
- [ ] playthrough reports `memory at Title after the ending differs from the first Title reading: ...`.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
No src/ edits. No remote runs.
