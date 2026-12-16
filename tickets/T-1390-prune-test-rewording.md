---
id: T-1390
title: prune test: assert the T-1386 bad-ref wording
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/prune.test.ts]
---
## Goal
Review of T-1385 to T-1389: the bad --main apply test (around lines 122-127) also passes on the old message. Add assert.match(stderr, /--main ref "nope" not found/) and assert.doesNotMatch(stderr, /rev-list/). Show it fails against the old wording first.
