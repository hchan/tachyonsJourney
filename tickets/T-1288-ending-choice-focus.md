---
id: T-1288
title: EndingChoicePanel focus after each pick
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/EndingChoicePanel.test.ts]
---
## Goal
After a pick the teach card gets tabIndex -1 and focus. Test that a second pick focuses it again, and Continue stays in the DOM.
