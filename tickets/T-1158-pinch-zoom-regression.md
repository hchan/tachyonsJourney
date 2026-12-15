---
id: T-1158
title: Stage must not block pinch-zoom: touch-action none on canvas only
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/indexCss.test.ts]
---
## Goal
Regression from T-1155 (bd09275), found by code-reviewer. touch-action: none on #game (index.html line 42) disables pinch-zoom for every DOM panel, which all sit inside #game, so touch users cannot zoom readable text (accessibility rule). Remove touch-action: none from #game and keep it on #game canvas (line 46); overscroll-behavior: none may stay on #game. Panels that scroll must still scroll. indexCss.test.ts says it keeps user zoom but only checks the meta tag: assert the #game rule does NOT contain touch-action: none and the #game canvas rule does. Acceptance: red on bd09275, green after. index.html is landing-risky: keep the diff tiny.
