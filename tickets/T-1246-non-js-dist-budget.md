---
id: T-1246
title: Weight budget for non-JS dist assets in size-check
kind: ci
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts]
---
## Goal
size-check counts only .js. Add a total raw-bytes budget for non-JS files under dist/assets, excluding .glb (glb-budget covers those): measure the current real build, set the budget to that plus 10%, with a dated header comment like the JS budgets (budget is a process decision, owner delegated tooling), print a table row, exit 1 when over. Fails first: a fixture with one oversized .png exits 1; the real build still passes. Note in the report that 4060 art will need the budget raised.
