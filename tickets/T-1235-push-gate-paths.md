---
id: T-1235
title: tools/ci/push-gate.ts dirty-tree and red-run cleanup tests
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/push-gate.test.ts]
---
## Goal
New test under node --test: a dirty working tree makes push-gate exit 2; a red gate run removes its .scratch/push-gate-* clone. Copy the temp-git-repo setup of ci.test.ts rather than importing it. Tests only; if one goes red because of a code bug, stop and report, file no code fix. Never push.
