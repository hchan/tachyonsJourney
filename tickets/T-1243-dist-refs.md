---
id: T-1243
title: Static dist reference check (tools/ci/dist-refs.ts)
kind: ci
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/dist-refs.ts, tools/ci/dist-refs.test.ts]
---
## Goal
node tools/ci/dist-refs.ts [distDir] [base] reads every dist/*.html (incl. privacy.html). Each src/href must be data:, start with base, and point to a file that exists in dist. A /assets/ path while base is /repo/ must fail. Exit 0 ok, 1 problems, 2 no dist. Test fixtures in a temp dir under the repo's test tmp convention (see T-0294; no OS tmpdir): bad base prefix exits 1, missing file exits 1, good fixture exits 0. Do not touch package.json or workflows.
