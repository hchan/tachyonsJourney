---
id: T-0925
title: Tests for the body and display font stacks
kind: task
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/fonts.test.ts]
---
## Goal
`src/game/ui/fonts.ts` has no test. Cover `bodyFontStack` (ends in a generic serif fallback, ACCESSIBILITY X4), `fontUrl` with a non-root base, and `loadFonts` when the FontFace load rejects (no throw). Test file only.
## Acceptance
- [ ] The new test fails if `bodyFontStack()` loses its generic `serif` fallback.
- [ ] `corepack pnpm gate` exits 0.
