---
id: T-0999
title: docs/KEYBOARD.md: every key on every screen, as built
kind: docs
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-0985, T-0994, T-0995, T-0996]
files: [docs/KEYBOARD.md, docs/README.md]
---
## Goal
List every key on every screen as built (read the scenes and DOM panels); include the held-key rule (confirm keys ignore auto-repeat; movement and jump may repeat). Docs describe only what exists; mark anything planned "(planned)". Add one row to docs/README.md.
## Acceptance
- [ ] docs-links and docs-planned checks pass; `corepack pnpm gate` exits 0.
