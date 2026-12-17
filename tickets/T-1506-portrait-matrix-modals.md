---
id: T-1506
title: qa: the matrix accepts and checks portrait modals
kind: qa
chapter: none
status: ready
priority: normal
size: M
model: sonnet
depends: []
files: [tools/qa/resolutions.ts, tools/qa/resolutions.test.ts, tools/qa/suites/matrix.ts, docs/qa/resolutions.md]
---
## Goal
In portrait (390x844) the dialogue box is a modal sheet: the rule that sections and the dialogue box sit inside the canvas box must instead require them inside the window and not overlapping the canvas picture. Also measure the settings panel and one mini-game screen at 390x844. Unit-test the pure rule; tests must never start a real build or Chrome. Update docs/qa/resolutions.md. Run the tools tests via node --test and the gate; the main session runs qa suites.
