---
id: T-0883
title: ADR 0006 still says chapter 10 stays a typed placeholder
kind: docs
status: draft
chapter: ch10
parent: T-0850
priority: low
size: S
model: sonnet
depends: [T-0850]
files: [docs/adr/0006-story-as-data.md]
---
## Goal
docs/adr/0006-story-as-data.md:38 says "Chapter 10 stays a typed placeholder until its story is approved." Match CLAUDE.md: ch10 is a draft (T-0812) until the owner approves its story. Found while checking T-0850 acceptance grep.
## Acceptance
- [ ] `git grep -niE "chapter 10 stays a typed placeholder" docs` prints nothing.
- [ ] `corepack pnpm gate` exits 0.
