---
id: T-1362
title: kindCopy test: plant through the collector, tighten skips and floors
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/story/kindCopy.test.ts]
---
## Goal
Code review of T-1354 found: (1) the planted line is added after collection so it does not prove collect works; plant via collect({ card: { body: "You failed." } }, "P") and assert one hit. (2) Skipped keys next and chapter appear in no scanned data but would silently hide a future text field; drop them (keep id, chapterId, outcome, ending only if the data needs them) or limit to exact paths. (3) The single >50 floor hides an emptied source; assert each source except STRING_MEMORIES (empty by T-0701) collects at least one entry. (4) Remove the unused export of shamingHits. Never reword story text.
