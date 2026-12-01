---
id: T-0009
title: GitHub workflow: CI (gate on push and pull request)
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0007]
files: [.github/workflows/ci.yml]
---
## Goal
Run the full gate on push to master, pull requests and manual dispatch. SHA-pinned actions (verify the pins first), top-level permissions: contents: read, timeout-minutes, concurrency, corepack pnpm with --frozen-lockfile, Node from .nvmrc. No deploy here.

## Acceptance
- [ ] Workflow lints locally (actionlint if present); a push by the owner shows a green run.
