---
id: T-1405
title: Entry chunk is over its gzip budget on master (32.54 kB vs 32.50 kB)
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/size-check.ts, docs/BUNDLE-SIZE.md]
---
## Goal
`corepack pnpm gate` fails at `size-check`: the entry chunk measures 32.54 kB gzip on master before T-1398 (32.66 kB with it) against a 32.50 kB budget. Either move code out of the entry chunk (lazy-load) or re-measure and raise the entry budget with a dated note, as earlier size-check entries do. Do not weaken the phaser or three budgets.
