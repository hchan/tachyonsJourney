---
id: T-1050
title: Every backticked src/, tools/ or public/ path in docs/ exists
kind: ci
chapter: none
parent: none
status: dropped
priority: high
size: S
model: sonnet
depends: []
files: [tools/ci/docs-paths.test.ts, docs/ASSETS.md]
---
## Goal
First read tools/ci/docs-links.test.ts and make sure it does not already cover backticked paths. New node --test scanning docs/**/*.md for backticked src/, tools/, public/ paths: each must exist (a short module path like src/core/save resolves with .ts added; lines containing (planned) are allowed; ignore globs). Known misses: public/assets/3d/ and public/assets/models; mark them (planned) or reword in the doc that names them. Do NOT edit docs/OPTIMISTIC-CI.md, CLAUDE.md or tickets/README.md; at most 3 other docs, add each to the commit and list them.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.

Dropped: tools/ci/docs-links.test.ts already scans backticked src/, tools/ and public/ paths; known misses are marked (planned).
