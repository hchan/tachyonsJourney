---
id: T-1075
title: WordBookPanel: test Tab trap and no-match filter
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/WordBookPanel.test.ts]
---
## Goal
Add tests: Tab and Shift+Tab wrap through filter, list and Close; a filter matching nothing shows an empty list and the no-matches text; no behaviour change. Production code only if a test exposes a real bug (then say so in the report).
