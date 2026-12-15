---
id: T-1256
title: tickets.ts and README status lists agree
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [tools/ci/tickets.ts, tools/ci/tickets.test.ts]
---
## Goal
Export STATUSES from tickets.ts (the only code change). Add a test that parses the status: line of tickets/README.md (resolve via import.meta.dirname) and compares it as a set both ways to STATUSES; clear failure if the line is not found. Do not edit the README. Show it red by removing blocked from STATUSES temporarily.
Never push. If a result needs a content or budget decision, allowlist or comment with a reason and report; do not edit game copy or raise a budget silently.
