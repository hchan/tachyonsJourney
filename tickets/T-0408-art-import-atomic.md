---
id: T-0408
title: art-import writes all or nothing
kind: ci
status: ready
chapter: none
size: S
model: sonnet
depends: []
files: [tools/ci/art-import.ts, tools/ci/art-import.test.ts]
---

## Goal

Code review of T-0169 (`tools/ci/art-import.ts`):

1. (Major, ~99-107) The manifest rebuild runs after the GLB copy, provenance write and LICENSES row. If any existing GLB under `public/assets/models` is bad, it throws a non-`ImportError` after the writes, and a retry is refused as "already imported". Build the manifest text (and check existing GLBs) before any write, wrap those errors as `ImportError`, and write all files at the end. If a write still fails, remove the new GLB and provenance file.
2. (~74) Also refuse as "already imported" when the provenance destination exists.
3. (~41, ~62) A missing GLB gives a raw ENOENT. Return `fail('<file>: cannot read')`. A missing provenance file says "cannot read", not "not readable JSON".
4. Tests: the "writes nothing" test also checks LICENSES.md is unchanged and no `src/` was written. Add a case with a bad GLB already in `models/` that asserts nothing was written.
5. (Nit, ~76) Comment why the `stages` cast is safe.

Do NOT run Prettier outside these files.

## Acceptance

- New tests fail first, then pass. `corepack pnpm gate` exits 0.
