---
id: T-0171
title: Optional ChapterArt manifest on Chapter
kind: feature
status: ready
chapter: all
parent: T-0043
size: S
model: sonnet
depends: []
files: [src/story/types.ts, src/story/art.test.ts]
---
## Goal
Add optional art?: ChapterArt {backdrop, props:[{id,slot}], cast:[ids]} to Chapter. Ids only, no URLs. ONLY ticket allowed to edit types.ts; run alone.

## Acceptance
- [ ] typecheck passes; a chapter without art is still valid.
- [ ] Tests fail with the module removed. corepack pnpm gate green.

## Audit note (2026-12-01)
`depends` is empty.
