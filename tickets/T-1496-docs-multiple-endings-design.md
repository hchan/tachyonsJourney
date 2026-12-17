---
id: T-1496
title: docs: GAME-DESIGN and CHAPTERS say multiple endings, not a single canonical one
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/GAME-DESIGN.md, docs/story/CHAPTERS.md]
---
## Goal
Owner decided (2026-12-16): the game has multiple endings; the chapter 12 fate choice (T-0445) stands and supersedes "canonical ending only". `CANONICAL_ENDING` (Phase Transition) now means the default ending (no choice made, fallback for unknown ids). Docs describe only what exists.
- docs/GAME-DESIGN.md ~l.56: replace "The ending is always the canonical Phase Transition for now (...)" with: the game has five endings; the chapter 12 fate choice picks one; with no choice made the ending is Phase Transition (`CANONICAL_ENDING`, the default). Keep the link to story/ENDINGS.md.
- docs/GAME-DESIGN.md ~l.76 (D5 row): "How the ending is chosen | **Decided:** multiple endings. A chapter 12 fate-choice menu (T-0445); Phase Transition is the default." This also removes the stale "(planned)" next to dropped T-0055.
- docs/story/CHAPTERS.md ~l.64: "`ch12-you-found-me` ends in the fate choice; Phase Transition is the default ending." ~l.65: "(canonical)" becomes "(default)".
Edit only these two files. Verify the cited lines by reading first; keep every other word. Run `corepack pnpm lint` and the gate.
