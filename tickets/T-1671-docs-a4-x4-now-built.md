---
id: T-1671
title: Docs say A4 (harsh-word lint) and X4 (Plain font) exist, not planned
kind: docs
status: ready
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: [T-1669, T-1670]
files: [docs/ACCESSIBILITY.md, docs/AUDIENCE.md]
---
## Goal
T-1669 and T-1670 have landed, so the docs-planned guard now fails on three `(planned)` markers (docs/ACCESSIBILITY.md:165, docs/AUDIENCE.md:56 and :72). That blocks the push. Rewrite those three spots to describe what exists:
- **ACCESSIBILITY X4:** an opt-in "Plain font (easier to read)" checkbox in Settings (`plainFont`, default off, saved). It sets `data-plain-font` on the page root (`src/game/ui/applySettings.ts`), and `displayFontStack()` in `src/game/ui/fonts.ts` then returns a sans-serif stack (Verdana, Arial) instead of Tangerine. Text switches font the next time it is drawn. Keep the "Decided 2026-12-19 ..." sentence. If ACCESSIBILITY.md has a settings list elsewhere, add Plain font there too.
- **AUDIENCE line 56 and A4 row:** the lint guard exists: `HARSH_WORDS` in `src/core/kindWords.ts`, applied by the `harsh` rule in `src/story/story-text-lint.test.ts`.
Cite paths that exist, and never put `path:line` inside backticks (accessibilityDoc.test.ts rejects it).

## Acceptance
- Fails first: `node tools/ci/docs-planned.ts` (or whatever check land.ts runs; find it in tools/ci) reports the three lines before the edit and nothing after.
- Whole-folder vitest on src/game, src/core and src/story, typecheck and lint pass. docs-reviewer afterwards.
