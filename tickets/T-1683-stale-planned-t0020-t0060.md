---
id: T-1683
title: Clear stale (planned) markers next to done T-0020 and T-0060 in two docs
kind: fix
status: ready
chapter: none
parent: T-0090
size: XS
model: sonnet
priority: high
depends: [T-1681]
files: [docs/art/GPU-ART.md, docs/legacy/MIGRATION.md]
---
## Goal
T-0020 and T-0060 are now done (commit f1b7f92d). `corepack pnpm docs:planned` (gate step, not part of check:post-merge) now fails, so push:main refuses master:

```
docs/art/GPU-ART.md:3: (planned) but T-0020 is done
docs/art/GPU-ART.md:3: (planned) but T-0060 is done
docs/legacy/MIGRATION.md:17: (planned) but T-0020 is done
```

- docs/art/GPU-ART.md line 3 is one long paragraph line. It lists sources (T-0043, T-0020, T-0058, T-0060) and then says "the first real run is `(planned)`". Keep every fact. Move the "Status: ..." part (through "Parent ticket: T-0043.") onto its own paragraph line, so the `(planned)` marker is no longer on a line with a done id. The first GPU run really is still planned; keep that marker.
- docs/legacy/MIGRATION.md line 17: the three.js `WebGLRenderer` owned by `ThreeHost` with a `PerspectiveCamera` exists now (src/three/ThreeHost.ts and the stages). Check in src/three what exists. Drop `(planned)` from that row only if it is true, and keep "(spike T-0020)", for example "(spike T-0020, done)". Check line 18 (lights) the same way, and fix it only if it is clearly stale. Docs describe only what exists.

## Acceptance
- [ ] Fails-first: `node tools/ci/docs-planned.ts` prints the three lines above before the edit and exits 0 after it.
- [ ] `corepack pnpm test`, typecheck and lint pass. Headless only; no build.
