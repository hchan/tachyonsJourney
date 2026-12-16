---
id: T-1462
title: PERFORMANCE.md describes the opening-card click in the perf suite
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/PERFORMANCE.md]
---
## Goal
docs/PERFORMANCE.md ~l.26 says the suite presses "Continue on Title". `tools/qa/suites/perf.ts` presses Continue or New game depending on save progress (~l.202), then clicks the opening card's Continue if present (`OPENING_CONTINUE_RE`, `OPENING_SCOPE`, l.23-24, l.208) and waits. Rewrite that line to give the order: seed save, Continue or New game, dismiss the opening card if it appears, then sample. Leave the save-version and step-index lines as they are.
