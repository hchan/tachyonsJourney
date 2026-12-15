---
id: T-1364
title: computeRenderScale: non-finite cap or pixelBudget
kind: code
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/core/renderScale.ts, src/core/renderScale.test.ts]
---
## Goal
computeRenderScale returns NaN when input.cap is NaN (Math.max(1, NaN ?? ...) chain), breaking its at-least-1 promise. Fix: a non-finite cap falls back to RENDER_SCALE_CAP and a non-finite or non-positive pixelBudget falls back to RENDER_PIXEL_BUDGET (owner said you decide: default, not 1). Test fails first: cap NaN, undefined, Infinity and pixelBudget NaN, 0, negative all give a finite result >= 1 and a multiple of 0.25. Existing tests still pass.
