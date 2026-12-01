---
id: T-0293
title: Run no-network, pc-secrets and art-provenance on the real tree in gate
kind: ci
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0282, T-0292]
files: [package.json]
---
## Goal
code-reviewer (2026-11-30): the scanners only run on fixtures, so a real `fetch(` in src/ merges green. Add them to `gate` (size-check waits for T-0274 budgets). package.json is single-writer, so this follows T-0282.

## Acceptance
- [ ] Gate runs the three scanners on the repo and exits 0; a planted violation makes it fail.
