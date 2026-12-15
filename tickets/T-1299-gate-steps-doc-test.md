---
id: T-1299
title: Test that docs name every gate step
kind: ci
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1296, T-1297]
files: [tools/ci/gate-steps-doc.test.ts]
---
## Goal
New test (reads package.json, never edits it): split the gate script into steps; the TESTING.md gate row and the RELEASE-CHECKLIST gate line each name every step. Include a mutation case. ADRs are left out.
