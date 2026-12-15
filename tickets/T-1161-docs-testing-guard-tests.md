---
id: T-1161
title: Docs: list the new guard tests in TESTING
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/TESTING.md]
---
## Goal
In the Mini-game contract test section add short entries for hintButton.contract.test.ts and skipKeyboard.contract.test.ts with their stub self-checks (T-1146, T-1147, T-1151), heldKey.contract.test.ts (T-1150), pointerOnly.contract.test.ts (T-1157, T-1159), src/game/ui/hitTarget.contract.test.ts (T-1156, T-1159), BigBangScene.flashRate.test.ts (T-1145) and indexCss.test.ts (T-1155, T-1158).
Docs describe only what exists: check each claim against the source and tests; mark anything planned as (planned). No GPU host details. docs-links test must stay green.
Acceptance: corepack pnpm test passes (docs tests).
