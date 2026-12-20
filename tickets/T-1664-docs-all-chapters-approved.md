---
id: T-1664
title: Docs and CLAUDE.md say every chapter is approved, not just ch10
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1663]
files: [CLAUDE.md, docs/story/MINIGAME-PLAN.md, docs/RELEASE-CHECKLIST.md, docs/DEFINITION-OF-DONE.md, docs/adr/0006-story-as-data.md, docs/SCIENCE-NOTES.md, docs/TESTING.md, docs/art/GPU-ART.md, docs/art/ASSET-LIST.md, docs/art/STYLE-BIBLE.md, docs/GAME-DESIGN.md]
---
## Goal
T-1663 set all 12 chapters to `status: 'approved'` (ch10 on 2026-12-17, the other 11 on 2026-12-19, owner). Several docs still say ch10 is a draft awaiting approval, or that only ch10 is approved. Update only these lines (found by docs-reviewer) so they describe what exists:
- CLAUDE.md:7 and CLAUDE.md:45 (say all 12 chapters are approved by the owner: ch10 on 2026-12-17, the rest on 2026-12-19).
- docs/story/MINIGAME-PLAN.md:20 ("chapter draft T-0040").
- docs/RELEASE-CHECKLIST.md:70 (D11 says ch10 is still a draft).
- docs/DEFINITION-OF-DONE.md:32 ("Chapter 10 stays a draft").
- docs/adr/0006-story-as-data.md:38 ("Chapter 10 is a draft"). An ADR is history: add a dated note rather than rewriting the decision.
- docs/SCIENCE-NOTES.md:127 ("owner review pending").
- docs/TESTING.md:94 ("draft ch10").
- docs/art/GPU-ART.md:40, docs/art/ASSET-LIST.md:24 and :55, docs/art/STYLE-BIBLE.md:27 (Ingrid's art "after owner approves the draft"; the chapter is approved, so her art is no longer blocked on approval; keep any other blocker that is still true).
- docs/GAME-DESIGN.md:54 (only ch10 named as approved).
Leave README.md alone (owner file). Change nothing else.

## Acceptance
- `git grep -nE "ch10.*draft|draft ch10|Chapter 10 (is|stays) a draft|approval pending|owner review pending" -- docs CLAUDE.md` returns nothing that claims a chapter is still a draft (fails first: it matches today).
- Whole-folder vitest on src/story and src/game (some tests read docs), typecheck, lint pass. docs-reviewer afterwards.
