---
id: T-0061
title: Apply science-fact-checker and tone-editor findings to the story drafts
kind: content
status: in-progress
chapter: all
parent: none
size: M
model: sonnet
depends: [T-0015, T-0016, T-0017]
files: [src/story/chapters/ch*.ts]
---
## Goal
Fix every "Wrong" and "Must fix" finding, the missing what-if facts steps, and the tone should-fixes in ch01-ch12 (ch10 untouched). Speaker ids become lowercase kebab: narrator, tachyon, girl-tachyon, garry, harry-and-helen, tera.

## Acceptance
- [ ] Gate green; no chapter says 50 million years or a "centre" of the universe.
- [ ] Every fact tagged what-if is reachable from a facts step.
- [ ] Speaker ids consistent across chapters (test).

## Notes / DO NOT
Split into three builders by chapter range. Do not edit types.ts or index.ts.
