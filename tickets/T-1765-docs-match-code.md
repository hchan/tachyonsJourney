---
id: T-1765
title: Fix docs that contradict the code
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md, docs/ARCHITECTURE.md, docs/MINIGAMES.md, docs/CHAPTER-FLOW.md]
---
## Goal
A docs check on 2026-12-23 found these claims the code contradicts. Confirm each against the code before editing; line numbers are approximate. If one turns out to be right already, leave it and say so in the report.

THREE-BRIDGE.md
- Line 35 says no scene mounts `ChapterStage`. `StoryScene` (through `src/game/scenes/storyStage.ts`) and `TrailerScene` do.
- Line 53 lists the `redshift-field` backdrop as unused. Chapter 10 uses it.
- Line 120 says no 2D fallback is built. `StoryScene` fades in a star field after 2 s of context loss; elsewhere the back canvas stays hidden.

ARCHITECTURE.md
- Line 9 says Core imports only story types. It imports story data too.
- Lines 51-55 say Force is unwired and Kitchen, Barcode and Fossils are bonus games. All are chapter steps: `ch09.force`, `ch02.kitchen`, `ch04.barcode`, `ch08.fossils`.

MINIGAMES.md
- Lines 31-34 and 103-107 say there are four bonus games and in-chapter placement is planned. Only `ch10.redshift` is a bonus game (`src/core/bonusGames.ts`); the other extras are chapter steps.
- Line 109: `?minigame=chNN` opens the chapter's first mini-game step (`src/game/boot.ts`).
- Line 58: in Colour Pick the first two wrong picks in a round show a hint; the third calls `missed()`.
- Line 44: the `fusionChain.ts` paragraph belongs under StarKitchen. Fusion's pure rules are in `src/core/fusion.ts`.
- Line 14, the contract: add that a spec's optional `intro` shows above `howToPlay`, through `introLine()`.

CHAPTER-FLOW.md
- Line 17: chapter 1's step sequence leaves out a facts step. Write it from `ch01-she-said-yes.ts`.
- Line 39: ch02's dev entry opens `ch02.game`, its first mini-game step, not `ch02.kitchen`.

Leave the 3D string text alone; T-1761 owns it.

## Acceptance
- Each corrected line names a file or id that exists.
- Gate green. docs-reviewer runs after landing.
