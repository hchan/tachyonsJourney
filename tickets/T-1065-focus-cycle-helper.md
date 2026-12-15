---
id: T-1065
title: Shared Tab focus-cycle helper (pilot on two panels)
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/focusCycle.ts, src/game/ui/focusCycle.test.ts, src/game/ui/WordBookPanel.ts, src/game/ui/FactBookPanel.ts]
---
## Goal
About 16 panels copy the Tab trap '(at + step + order.length) % order.length'. Add a pure nextFocusIndex(order, active, shift) with tests (empty list, focused element outside the list, Shift+Tab from first) and migrate only WordBookPanel and FactBookPanel; their tests stay green. Follow-ups migrate the rest in groups of 4-5.
