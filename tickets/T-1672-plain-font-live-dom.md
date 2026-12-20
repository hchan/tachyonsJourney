---
id: T-1672
title: Plain font switches DOM text already on screen
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1670]
files: [src/game/ui/fonts.ts, src/game/ui/fonts.test.ts, src/game/ui/applySettings.ts, src/game/ui/applySettings.test.ts, src/game/ui/DialogueBox.ts, src/game/ui/FactCardView.ts, src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterRecapCard.ts, src/game/shell.test.ts]
---
## Goal
From the T-1670 review: if a child ticks "Plain font" mid-chapter, the DialogueBox speaker name (DialogueBox.ts:142, set once in the constructor) keeps Tangerine until the next scene. DOM text can switch live, but Phaser canvas text cannot resolve CSS variables.
- Add `displayFontCss()` to fonts.ts, returning `var(--tj-display-font, <displayFontStack default>)`.
- applySettings sets `--tj-display-font` on the root element to the plain stack when `plainFont` is on, and removes the property when it is off.
- Switch only the four DOM callers (DialogueBox, FactCardView, ChapterOpeningCard, ChapterRecapCard) to `displayFontCss()`.
- Canvas callers (TitleScene, WormholeScene, BigBangScene) keep `displayFontStack()`. Do not touch them.
- If a test outside `files:` pins a fontFamily string, STOP and report it.

## Acceptance
- Fails first: an applySettings test shows that the `--tj-display-font` property is set with plainFont true and removed with false. A DialogueBox or fonts test shows the speaker style uses the var.
- Whole-folder vitest on src/game, src/core and src/story, typecheck and lint pass. Then code-reviewer and three-disposal-reviewer (no new listeners expected).

## Landing note (2026-12-19)

src/game/shell.test.ts was added to `files:` during the build. Its fake root `style` needed `setProperty` and `removeProperty` stubs, because `applySettings` now writes `--tj-display-font`. A test that each DOM caller uses `displayFontCss()` follows in T-1674.
