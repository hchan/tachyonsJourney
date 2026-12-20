---
id: T-1666
title: Settle the stale "Open decisions" in five design docs and the docs index
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1664]
files: [docs/GAME-DESIGN.md, docs/story/VOICE.md, docs/story/ENDINGS.md, docs/AUDIENCE.md, docs/ACCESSIBILITY.md, docs/README.md, docs/story/CAST.md]
---
## Goal
T-0038 is done and all 12 chapters are approved (T-1663), but docs/README.md:19-27 still labels GAME-DESIGN, story/VOICE, story/ENDINGS, AUDIENCE and ACCESSIBILITY "draft, owner decisions open (T-0038)", and each has an "## Open decisions" section (GAME-DESIGN.md:68, VOICE.md:59, story/ENDINGS.md:55, AUDIENCE.md:65, ACCESSIBILITY.md:158). docs/story/CAST.md:9 still says "ch10 draft".

For each open item, check the code, the tests, CLAUDE.md, the owner decisions recorded in tickets/done and the docs, and:
- If it is already settled (code or a recorded owner decision shows the answer), move it to a "## Decided" list in the same doc with one line of evidence (file:line or ticket id), and remove it from "Open decisions".
- If it is not settled, leave it under "Open decisions" unchanged, and list it in your report.
Then: set each doc's own "Status:" line and its row in docs/README.md to "current" if no open items remain, otherwise "current; N open decisions". Fix CAST.md:9 (ch10 is approved). Docs describe only what exists. Never invent a decision.

## Acceptance
- `git grep -n "owner decisions open (T-0038)" docs` returns nothing (fails first: 5 matches today).
- `git grep -n "ch10 draft" docs` returns nothing (fails first).
- Every item moved to Decided has evidence; the report lists every item still open.
- Whole-folder vitest on src/story, src/game and src/core (some tests read docs), typecheck and lint pass. docs-reviewer afterwards.
