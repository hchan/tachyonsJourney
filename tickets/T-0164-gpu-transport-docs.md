---
id: T-0164
title: Docs for the direct GPU transport
kind: docs
status: draft
chapter: none
parent: T-0043
size: S
model: sonnet
depends: [T-0160, T-0161, T-0162, T-0163]
files: [docs/art/GPU-TRANSPORT.md, docs/art/GPU-ART.md, docs/README.md]
---
## Goal
Describe what exists (config precedence, modes, exit codes, redaction). Mark planned items (planned). No host, IP, user or key.

## Acceptance
- [ ] docs-reviewer clean.

## Opus plan 2026-11-30
Run last. Also fix docs/art/GPU-ART.md section 6, which still says the config lives outside every repo (owner decided: in the repo, gitignored). T-0110 and T-0116 are superseded or need rewriting once the sibling's `ctl.py` answers their open questions.
