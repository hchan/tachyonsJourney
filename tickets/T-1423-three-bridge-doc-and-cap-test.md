---
id: T-1423
title: THREE-BRIDGE.md stops contradicting itself; QA cap constant is tested against ThreeHost
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/THREE-BRIDGE.md, tools/qa/resolutions.test.ts]
---
## Goal
1. `docs/THREE-BRIDGE.md` line ~93 says "both canvases have the same buffer", line ~95 says the three buffer can be smaller on phones. Fix the first and say the QA matrix accepts the smaller buffer (T-1417).
2. `THREE_MAX_PIXEL_RATIO` (tools/qa/resolutions.ts) is only a commented copy of `DEFAULT_MAX_PIXEL_RATIO` in `src/three/ThreeHost.ts`. Add a test in resolutions.test.ts that reads ThreeHost.ts as text (no import, so three is not loaded) and checks both values match.
Fails first: the test fails if the two values differ (check by temporarily changing the regex target in the test, not the source).
