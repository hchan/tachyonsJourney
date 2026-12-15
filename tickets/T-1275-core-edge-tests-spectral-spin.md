---
id: T-1275
title: Edge tests for elementCount and retryRound
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/spectralLines.test.ts, src/core/spinPair.test.ts]
---
## Goal
elementCount: gentle stays 1 every round; normal is 2 in rounds 0 and 1 and 3 from round 2. retryRound: after the free replay is used it sets replayUsed false, progress 0, phase playing, and keeps the round index. Prove each test goes red under a local mutation (for example >= 2 to > 2), but never commit the mutation.
