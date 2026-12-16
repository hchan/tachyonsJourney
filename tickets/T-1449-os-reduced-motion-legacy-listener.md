---
id: T-1449
title: watchOsReducedMotion falls back to addListener and never throws
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/applySettings.ts, src/game/ui/applySettings.test.ts]
---
## Goal
`watchOsReducedMotion` (applySettings.ts ~38-40) calls `mql.addEventListener` unguarded; older Safari only has `addListener`. Use addEventListener when present, else addListener/removeListener, else return a no-op remover. It must never throw (its sibling `readOsReducedMotion` never does).
Fails first: a fake matchMedia result with only addListener/removeListener does not throw, the callback fires on change, and the remover calls removeListener; one with neither returns a no-op.
