---
id: T-1086
title: docs/README.md: update the remote-gate row (runner exists)
kind: docs
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/README.md]
---
## Goal
Line 53 says 'Design: run the gate on the GPU PC' with status planned, but docs/ci/REMOTE-GATE.md (T-1080) says the runner exists and is unit-tested. Reword the row and set the status the way the GPU-ART row (line ~85) does: 'partly exists', with the tests that need git marked (planned). Follow the README status rule at lines ~102-107. Docs-reviewer must pass. No host details.
