---
id: T-1331
title: ci:land checks node_modules links before merging
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1324]
files: [tools/ci/land.ts, tools/ci/land.test.ts]
---
## Goal
Review of T-1324: the link check runs only after a green check, so bad links that turn the check red hit bisect first and the repair hint never prints. Also run worktreeLinks before merging and stop early (exit 1, nothing merged) with the same hint. A scan error must use its own flag and message, not the string (scan error) in the link list. Do not write last-green when the link check will fail, or fix the header comment to match the code. Tests first.
