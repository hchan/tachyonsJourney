---
id: T-1279
title: Clear stale (planned, T-NNNN) markers whose tickets are done
kind: docs
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/RELEASE-CHECKLIST.md, docs/legacy/MIGRATION.md, docs/ci/REMOTE-GATE.md]
---
## Goal
These markers cite done tickets but still say planned: T-0091 (release-assets.ts exists), T-0021, T-0019, T-0005 and T-1105. Reword each line to describe what exists (check the code first). Leave T-0099 (blocked) and markers for dropped tickets alone. Acceptance: grep -nE '\(planned[,;][^)]*T-(0091|0021|0019|0005|1105)' over docs/ returns nothing and corepack pnpm gate passes. Run docs-reviewer.
