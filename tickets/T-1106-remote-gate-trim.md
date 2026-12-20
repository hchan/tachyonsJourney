---
id: T-1106
title: Docs: trim REMOTE-GATE Current section and add git-tests id
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1105]
files: [docs/ci/REMOTE-GATE.md, docs/README.md]
---
## Goal
Cut the 'Current' bullets that repeat later sections (sync, guards, lock, redact) to one line each with a link. Add T-1105 to every '(planned)' git-tests marker and the README row at line 53. Fix prettier --check on both files. Acceptance: prettier passes, docs-reviewer clean, node tools/ci/pc-secrets.ts clean, no host details.

## Unblocked (2026-12-19)

T-1105 is done. Per the release-checklist planner, the REMOTE-GATE body already names T-1105; what remains is the docs/README.md row and the trim of the Current section.
