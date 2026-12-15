---
id: T-1041
title: Make risk.ts treat every shared single-writer file as risky
kind: ci
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/risk.ts, tools/ci/risk.test.ts]
---
## Goal
RISKY in risk.ts omits src/game/Director.ts, public/assets/LICENSES.md, CLAUDE.md and tickets/README.md. Add them, plus a test asserting isRisky for each shared file listed in CLAUDE.md. Do not edit docs/OPTIMISTIC-CI.md; file a follow-up for it.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state, then passes.
