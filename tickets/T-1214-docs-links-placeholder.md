---
id: T-1214
title: docs-links: flag tickets/T-new-* placeholders in docs
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1212, T-1213]
files: [tools/ci/docs-links.test.ts]
---
## Goal
Landing numbers T-new-* placeholders but never fixes docs that cite them. Fail when docs/**, README.md or CLAUDE.md mention tickets/T-new-*. Use the existing docs-links module and test (confirm which file holds the check; add the logic there and list it in files). Red first with a fixture; the real repo must pass; runs under node --test.
