---
id: T-1155
title: Stage: viewport-fit=cover, touch-action none, overscroll none
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [index.html, src/game/ui/indexCss.test.ts]
---
## Goal
The viewport meta has no viewport-fit=cover, so env(safe-area-inset-*) rules resolve to 0 on notched phones. #game and the canvas have no touch-action: none or overscroll-behavior: none, so a drag can scroll or pull-to-refresh and a pinch can zoom the page. Add all three; keep user zoom allowed for accessibility (no user-scalable=no, no maximum-scale). DOM panels scroll inside their own elements and must still scroll. Acceptance: indexCss.test.ts (extend it, or create indexMeta-style test if absent) asserts the meta contains viewport-fit=cover and the #game rule contains touch-action: none and overscroll-behavior: none; red before. index.html is a landing-risky file: keep the diff small.
