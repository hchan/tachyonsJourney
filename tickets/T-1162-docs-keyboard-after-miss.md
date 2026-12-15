---
id: T-1162
title: Docs: keyboard and input after a miss
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/KEYBOARD.md, docs/ACCESSIBILITY.md, docs/CHAPTER-FLOW.md]
---
## Goal
Say focus moves to Hint after Try again (T-1148), Space after Try again no longer toggles Hint (T-1150), a keyboard Skip sends exactly one skipped result (T-1147). State the rule: no mouse-only or touch-only listeners (T-1157). In ACCESSIBILITY Flashes point to the flash-rate test; in Input point to the 44 px hit-target guard.
Docs describe only what exists: check each claim against the source and tests; mark anything planned as (planned). No GPU host details. docs-links test must stay green.
Acceptance: corepack pnpm test passes (docs tests).
