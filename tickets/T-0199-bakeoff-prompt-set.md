---
id: T-0199
title: Bake-off prompt set (10 prompts, fixed seeds)
kind: art
status: blocked
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0112]
files: [art/bakeoff/prompts.json, tools/gpu/test_bakeoff_prompts.py]
---
## Goal
Ten prompts covering the cast, a planet, a nebula and a UI icon in the style bible, each with a fixed seed. Blocked until the style bible T-0112 exists.

## Acceptance
- [ ] A test validates the JSON schema: 10 ids, seeds, no duplicate ids.
- [ ] gate green.
