---
id: T-1626
title: Add Tachyon's worry that his journey might end in ch11
kind: content
status: ready
chapter: ch11
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch11-war-within-the-universe.test.ts]
---
## Goal
The story spec (README.md ch11) says Tachyon was disturbed to learn his journey would come to an end one day. ch11 never says this. Insert one Tachyon line in the `ch11.beyond` beat, between `ch11.beyond.4` and `ch11.beyond.5`:

- id `ch11.beyond.4b`, speaker `tachyon`, text: "So ... one day, even my journey might end?"

Reviewed 2026-12-19: science-fact-checker LAND; dialogue-tone-editor proposed the question form (its leading "Wait ..." dropped because `.2b` already opens with it). Owner rule 2026-12-19 (go Recommended): built as the recommended text; the owner may veto it. No other text changes.

## Acceptance
- Fails first: a test in the ch11 test file expects `ch11.beyond.4b` spoken by tachyon, directly after `.4` and directly before `.5`.
- Existing ch11 and story tests pass (if a test pins the beat's line count, stop and report).
- Gate green. dialogue-tone-editor and science-fact-checker run before landing.
