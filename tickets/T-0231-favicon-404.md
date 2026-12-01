---
id: T-0231
title: Add a favicon (QA smoke finds /favicon.ico 404)
kind: code
status: ready
chapter: none
parent: T-0221
size: S
model: sonnet
depends: [T-0221]
files: [index.html, public/assets/LICENSES.md]
---
## Goal
`corepack pnpm qa smoke` fails on `HTTP 404: /favicon.ico` for the Title page. Add a favicon made in repo (or an inline `<link rel="icon" href="data:,">` to stop the request) and, if a file is added under `public/`, a LICENSES.md row.

## Acceptance
- [ ] `corepack pnpm qa smoke` exits 0.
