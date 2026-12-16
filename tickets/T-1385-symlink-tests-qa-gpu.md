---
id: T-1385
title: Symlink-launch tests for playthrough, gpu cli and glCount
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1381]
files: [tools/qa/glCount.test.ts, tools/qa/suites/playthrough.test.ts, tools/gpu/cli.test.ts]
---
## Goal
T-1381 left these three unchecked. Add a harmless usage or bad-arg symlink-launch test to glCount.test.ts (exists). For playthrough.ts and gpu/cli.ts add one only if a run exists that never builds, starts Chrome or contacts a GPU host; otherwise write the reason in a comment in an existing test file. Symlinks under ~/.scratch, env limited to PATH. No GPU host details.
