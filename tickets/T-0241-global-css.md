---
id: T-0241
title: Global CSS: scaled dialogs, sticky actions, 44px privacy link, rotate hint at bottom
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0240]
files: [index.html, src/game/ui/indexCss.test.ts]
---

## Goal
Resolution QA (T-0210, docs/qa/resolutions.md) found DOM overlays positioned against the window, not the canvas box. Plan: one .ui-root per game tracking the canvas box (reuses createStageFrame), CSS vars --ui-scale (canvas CSS width/1280 clamped 0.75..3), --stage-w, --stage-h on the root and html. Dialogs get font-size calc(1rem*var(--ui-scale,1)), width min(calc(28rem*var(--ui-scale,1)), 100vw - 2rem), max-height with overflow:auto; .dialog-actions{position:sticky;bottom:0}; .ui-root base styles; privacy link inline-flex min 44x44; rotate hint moves to the bottom so it no longer covers Menu.

## Acceptance
- [ ] indexCss.test.ts reads index.html and asserts the 44px privacy link and sticky .dialog-actions; fails on today's file.
- [ ] Gate green.
