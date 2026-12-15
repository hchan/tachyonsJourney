---
id: T-1082
title: Process docs tool-claims guard test
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/process-docs.test.ts]
---
## Goal
Add tools/ci/process-docs.test.ts (node --test) reading docs/OPTIMISTIC-CI.md, docs/TICKETS.md and docs/BRANCHING.md: every Script reference table row's script and test file exist, every --flag named appears in that script's source, and merge.ts exit codes the docs name (6 and 7) match the exit-code header comment in merge.ts. Find where ticket statuses are defined in tools/ci/ticketfiles.ts before checking TICKETS.md. Mutated-copy self-test. Docs only edited if a claim is already wrong.
