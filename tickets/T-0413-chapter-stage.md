---
id: T-0413
title: ChapterStage built from chapter.art (replaces T-0173)
kind: code
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/three/stages/backdrops.ts, tickets/T-0173-chapter-stage-from-art.md]
---

## Goal

Do what `tickets/T-0173-*.md` describes, now that T-0171 (ChapterArt type) and T-0172 (`src/three/assets/ArtSlot.ts`, `artCatalog.ts`) have landed: a ChapterStage built from `chapter.art`, using procedural stand-ins until real art exists, with ArtSlot for catalog models. Props move slower under reduced motion; motion is time-based. Read .claude/rules/three-render.md. Only ThreeHost owns the renderer. Do not mount it in StoryScene (that is T-0174).

This ticket allows one edit to the T-0173 ticket file: `status: dropped` and the line "Superseded by T-0413 (2026-12-01)." Do NOT run Prettier outside these files.

## Acceptance

- Test: `renderer.info.memory`-style counts return to baseline after two enter/exit cycles, textures included.
- `corepack pnpm gate` exits 0. The main session runs three-disposal-reviewer afterwards.
