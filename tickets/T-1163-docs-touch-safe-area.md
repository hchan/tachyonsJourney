---
id: T-1163
title: Docs: touch and safe-area stage
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/UI-SCALE.md]
---
## Goal
Under What exists add viewport-fit=cover in index.html, touch-action none on the canvas only (pinch-zoom still works on DOM panels) plus overscroll none (T-1155, T-1158), and createStageFrame padding by env(safe-area-inset-*) (T-1160). Note fixed dialog panels are centred against the viewport and not padded (not checked on a device).
Docs describe only what exists: check each claim against the source and tests; mark anything planned as (planned). No GPU host details. docs-links test must stay green.
Acceptance: corepack pnpm test passes (docs tests).
