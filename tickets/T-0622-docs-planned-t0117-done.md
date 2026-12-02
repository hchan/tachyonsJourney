---
id: T-0622
title: Fix red master - GPU docs still mark T-0117 stage scripts as planned
kind: fix
status: ready
chapter: none
size: S
model: sonnet
priority: high
depends: []
files: [docs/art/GPU-ART.md, docs/art/GPU-TRANSPORT.md]
---

## Goal

T-0117 landed (stage scripts `tools/gpu/stages/concept.py`, `cutout.py`, `_manifest.py`, `tools/gpu/requirements.txt`), so `docs:planned` fails on three lines that still mark them `(planned)`: GPU-ART.md 171 and 222, GPU-TRANSPORT.md 205. Reword them to describe what exists (T-0117 stages exist; T-0118's mesh/Blender stages stay `(planned)`, under a separate marker that does not name T-0117).

## Acceptance

- [ ] `corepack pnpm docs:planned` exits 0.
- [ ] `corepack pnpm gate` exits 0.
