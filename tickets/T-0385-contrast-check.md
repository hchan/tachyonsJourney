---
id: T-0385
title: WCAG contrast check for DOM text and remove the unused DialogueBox textScale option
kind: code
status: ready
chapter: none
size: M
model: sonnet
depends: []
files:
  - src/core/contrast.ts
  - src/core/contrast.test.ts
  - src/game/ui/contrast.test.ts
  - src/game/ui/DialogueBox.ts
  - src/game/ui/DialogueBox.test.ts
  - docs/ACCESSIBILITY.md
---

## Goal

Part G of T-0044 (the accessibility pass):
- Add a pure `contrastRatio(fg, bg)` to `src/core/contrast.ts`, using the WCAG 2.x relative-luminance formula for hex colours.
- Add `src/game/ui/contrast.test.ts`. It reads the text and background colour pairs of the DOM text boxes that have an explicit background (index.html, DialogueBox, SettingsPanel, FatalMessage, EndingScene, ResultScene) and checks each pair is at least 4.5:1. Read the colours from the source files (import constants if they're exported, or parse them), so the test fails if a colour changes.
- Title screen colours sit over the canvas, so they are out of scope.
- Remove the unused `textScale` option from DialogueBox. Text size reaches the dialogue through the root rem (T-0375).
- Update the contrast and text-size rows in docs/ACCESSIBILITY.md.

If a pair fails, do not edit that scene. Report the pair, mark it in the test with `it.todo` plus a comment, and list it under followups.

## Acceptance

- The contrastRatio unit tests use known values (#000/#fff = 21, #777/#fff ≈ 4.48).
- The pair test passes, apart from any pair marked todo and reported.
- `textScale` no longer appears in DialogueBox or its test.
- `corepack pnpm gate` exits 0.
