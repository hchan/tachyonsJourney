---
id: T-1286
title: Test the reduced-motion CSS block in index.html
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/indexCss.test.ts]
---
## Goal
index.html turns off animation, transition and smooth scroll with !important under html[data-reduced-motion="true"] for *, ::before and ::after. Add a test that fails if the selector, a property or !important is removed.
