---
id: T-0374
title: "Docs: accessibility, release checklist and no-game-over match the code"
kind: docs
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [docs/ACCESSIBILITY.md, docs/RELEASE-CHECKLIST.md, docs/NO-GAME-OVER.md, tickets/done/T-0374-docs-match-code.md]
---
## Goal
Some docs are out of date:
- docs/ACCESSIBILITY.md (~43-47) says there is no settings screen.
- docs/RELEASE-CHECKLIST.md (~38, ~67) says only chapter 2 has a real mini-game; all 11 written chapters have one (src/game/scenes/minigameMap.ts).
- docs/NO-GAME-OVER.md should describe the real attempt flow: hint and retry after one miss, skip after two (attemptPanel.ts).

Read the code and describe only what exists. Mark anything planned as (planned). Don't edit tickets; list any ticket that looks stale in your report instead.

## Acceptance
- [ ] Every path and command named exists, and `corepack pnpm gate` passes (the docs honesty test included).
