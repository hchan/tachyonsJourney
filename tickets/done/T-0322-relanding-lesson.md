---
id: T-0322
title: Record the re-landing and ticket-id lessons
kind: process
status: done
chapter: none
parent: T-0320
size: S
model: sonnet
depends: []
files: [CLAUDE.md, docs/DISPATCH.md, tickets/done/T-0322-relanding-lesson.md]
---

## Goal

Write down how to re-land a reverted ticket (as T-0320 did for T-0039) and how the main session picks ticket ids, so the mistake of merging master into an old branch is not repeated.

## Acceptance

- [ ] CLAUDE.md "Lessons learned" has both lessons.
- [ ] docs/DISPATCH.md has a "Re-landing a reverted ticket" section.
- [ ] `corepack pnpm gate` passes.

## Notes / DO NOT

- CLAUDE.md is single-writer: only this ticket edits it.
- Describe only what exists.
