---
id: T-0683
title: Bring the endings docs up to date (choice built, epilogue cards)
kind: docs
status: ready
chapter: ch12
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0682]
files: [docs/story/ENDINGS.md, docs/ENDINGS.md]
---
## Goal
Update the two endings docs so they match the code.

- In `docs/story/ENDINGS.md`, fix "How an ending is chosen today" (it still says only the canonical ending exists and the screen has only "Back to title").
- In the same file, update the phase table: phase 2 is the epilogue cards and phase 3 is the chapter 12 menu. Both are built, but the menu is not tied to chapter 11 yet. Phase 4 stays (planned).
- In `docs/ENDINGS.md`, add a paragraph on the epilogue cards.
- Docs describe only what exists. Do not rewrite story text.
- Do NOT run Prettier outside these files.
## Acceptance
- [ ] Every path and name in these docs exists. docs-reviewer passes.
- [ ] `corepack pnpm gate` exits 0
