---
id: T-0850
title: Remaining docs that still call chapter 10 a placeholder
kind: docs
status: ready
chapter: ch10
parent: T-0812
priority: normal
size: S
model: sonnet
depends: [T-0821]
files: [docs/DEFINITION-OF-DONE.md, docs/NO-GAME-OVER.md, docs/SCIENCE-NOTES.md, docs/RELEASE-CHECKLIST.md]
---
## Goal
From the docs-reviewer on T-0821:
- DEFINITION-OF-DONE.md:32 "Chapter 10 stays a typed placeholder until its story is approved" -> match CLAUDE.md (ch10 is a draft, T-0812, until the owner approves its story).
- NO-GAME-OVER.md:30 "chapter 10 has no mini-game yet" -> ch10 has the Redshift Ruler; the placeholder mini-game is only a fallback.
- SCIENCE-NOTES.md:3 header "no row is wired to src/story" -> adjust (the new ch10 rows cite `ch10.fact.*` ids); SCIENCE-NOTES.md:70 (SN-042) "Chapter 10 is never linked": check against src/story/discoveries.ts and fix or drop.
- RELEASE-CHECKLIST.md:69 (D11): keep the dated decision, add a note that ch10 is now a draft (T-0812).
## Acceptance
- [ ] `git grep -niE "chapter 10 (stays a typed placeholder|has no mini-game)" docs` prints nothing.
- [ ] `corepack pnpm gate` exits 0.
