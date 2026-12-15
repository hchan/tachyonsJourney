---
id: T-1101
title: Test: panels release document listeners after close
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
In the shared contract checker, count document listeners before open (after fixture setup, so PauseMenu's Escape listener is in the baseline) and after close, for every panel in REAL. Acceptance: deleting one cleanups.push in ChapterSelectPanel.ts turns ChapterSelect red; restore it; gate green.
