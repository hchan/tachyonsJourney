---
id: T-1382
title: Remote gate: require Node 22.18, not just major 22
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1377]
files: [tools/gpu/remote-gate.ts, tools/gpu/remote-gate.test.ts, docs/ci/REMOTE-GATE.md, docs/art/GPU-ART.md]
---
## Goal
T-1377 raised engines.node to >=22.18 but the remote gate only compares the major version, and the docs say Node 22 or newer. Check major and minor (22.18 or newer), let --setup-node run when older, add a test, and update the doc lines. No host details anywhere.
