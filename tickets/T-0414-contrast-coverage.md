---
id: T-0414
title: Contrast test covers every UI panel
kind: test
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/ui/contrast.test.ts]
---

## Goal

From the T-0044 audit: `src/game/ui/contrast.test.ts` does not cover the Fact book, PauseMenu, ChapterSelectPanel, CreditsPanel, ConfirmDialog, SoundCaption or the mini-game overlays. Extend it to check their text and background colour pairs at 4.5:1 (3:1 for large text), using the existing helpers. If a pair fails, do not change colours: list it in the report and mark it with a `KNOWN_LOW` entry so the main session can file a fix. Do NOT run Prettier outside this file.

## Acceptance

- `corepack pnpm gate` exits 0. Report every pair checked and any failure.
