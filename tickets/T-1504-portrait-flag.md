---
id: T-1504
title: code: a portrait-phone flag on the document
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/uiScale.ts, src/core/uiScale.test.ts, src/game/ui/uiRoot.ts, src/game/ui/uiRoot.test.ts, docs/UI-SCALE.md]
---
## Goal
Add pure isPortraitPhone(width, height) to src/core/uiScale.ts: true when height > width and width < 600. uiRoot sets data-portrait='true' on <html> accordingly, updates on resize and orientationchange, and removes the attribute and its listeners on destroy. Tests for the pure function (edges: 600 wide, square) and for uiRoot set/update/destroy. Document in UI-SCALE.md. Run vitest and the gate.
