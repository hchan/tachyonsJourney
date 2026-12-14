---
id: T-0244
title: Settings: 44px controls and a sticky Done row
kind: feature
status: dropped
chapter: none
size: S
model: sonnet
depends: [T-0230, T-0241]
files: [src/game/ui/SettingsPanel.ts, src/game/ui/SettingsPanel.test.ts]
---

## Goal
Resolution QA (T-0210, docs/qa/resolutions.md) found DOM overlays positioned against the window, not the canvas box. Plan: one .ui-root per game tracking the canvas box (reuses createStageFrame), CSS vars --ui-scale (canvas CSS width/1280 clamped 0.75..3), --stage-w, --stage-h on the root and html. Settings inputs are 24x24 and Done falls off-screen at 844x390. Make each label row a HIT_CSS target (or inputs HIT_CSS) and put Done inside .dialog-actions.

## Acceptance
- [ ] Test asserts input/label size is not 1.5rem and Done's parent has class dialog-actions; fails today.
- [ ] Gate green.

## Audit note (2026-12-01)
Superseded by T-0230, T-0241 and T-0243 (`HIT_CSS`, sticky Done footer).
