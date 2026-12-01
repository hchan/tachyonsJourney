---
id: T-0282
title: package.json scripts for land, prune and tickets
kind: ci
status: draft
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0279, T-0280, T-0192]
files: [package.json]
---
## Goal
Process plan (Opus, 2026-11-30). Add `ci:land`, `ci:prune`, `tickets:ready`, `tickets:lint` scripts (and `ci:merge` flags if needed). package.json is a single-writer shared file. No dependency changes.

## Acceptance
- [ ] Each script runs (`--help` or dry run) and `corepack pnpm gate` exits 0; pnpm-lock.yaml unchanged.
