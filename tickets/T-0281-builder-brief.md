---
id: T-0281
title: Tighter builder brief and fixed report shape
kind: process
status: review
chapter: none
parent: none
size: S
model: sonnet
depends: [T-0190]
files: [.claude/agents/builder.md, docs/DISPATCH.md, docs/DEFINITION-OF-DONE.md]
---
## Goal
Process plan (Opus, 2026-11-30). Builders never edit ticket status or CHANGELOG and never merge master into their branch (landing does that). The commit body carries a `Changelog:` line. Order: edit, gate, then one commit as the last step. "Fails first" is one of `yes` / `new-module (assertion: ...)` / `no`. Report is exactly 6 lines: sha, files, gate, fails-first, deviations, followups. Branch naming is `t-NNNN`. Follow-ups go in `tickets/T-new-<slug>.md` and are renumbered at landing.

## Acceptance
- [ ] docs-reviewer clean; no contradiction with tickets/README.md or CLAUDE.md.
