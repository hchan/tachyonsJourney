---
id: T-0240
title: UI root that tracks the canvas box, and UI scale maths
kind: feature
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [src/core/uiScale.ts, src/core/uiScale.test.ts, src/game/ui/uiRoot.ts, src/game/ui/uiRoot.test.ts, docs/UI-SCALE.md]
---

## Goal
Resolution QA (T-0210, docs/qa/resolutions.md) found DOM overlays positioned against the window, not the canvas box. Plan: one .ui-root per game tracking the canvas box (reuses createStageFrame), CSS vars --ui-scale (canvas CSS width/1280 clamped 0.75..3), --stage-w, --stage-h on the root and html. Add pure computeUiScale(cssW) (clamp 0.75..3), HIT_CSS = 'max(44px, calc(2.75rem * var(--ui-scale,1)))', uiFont(rem); and lazy uiRootFor(game): one .ui-root per game (pointer-events:none, children opt in), vars set on root and documentElement, removed with listeners on game destroy. No main.ts change.

## Acceptance
- [ ] computeUiScale: 390->0.75, 1280->1, 2560->2, 5120->3.
- [ ] Second uiRootFor call returns the same element; game destroy removes node and listeners.
- [ ] docs/UI-SCALE.md describes only what exists. Gate green.
