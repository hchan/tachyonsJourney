---
id: T-1376
title: Harden risk.test.ts temp-repo test
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/risk.test.ts]
---
## Goal
The bad-ref test runs git init and commit with the full process.env. Strip GIT_DIR, GIT_WORK_TREE and GIT_INDEX_FILE like prune.test.ts cleanEnv does, pass the cleaned env to git and to the risk.ts spawn, and add -c commit.gpgsign=false.
