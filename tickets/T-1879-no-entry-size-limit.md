---
id: T-1879
title: The bundle size check reports sizes and has no limits
kind: ci
status: ready
chapter: none
parent: none
priority: high
size: S
model: opus
depends: []
files: [tools/ci/size-check.ts, tools/ci/size-check.test.ts, tools/ci/bundle-doc.test.ts, tools/ci/exit-codes-doc.test.ts, vite.config.ts, docs/BUNDLE-SIZE.md, docs/TESTING.md, docs/README.md, docs/PERFORMANCE.md, docs/RELEASE-CHECKLIST.md, docs/art/GPU-ART.md, docs/GAME-DESIGN.md, docs/PLAYTEST.md, CLAUDE.md]
---
## Goal
Owner decision, 2026-12-24: drop the size limits, because this is not a phone game. The 36.15 kB startup limit blocked a push of a green master at 37.23 kB. The sizes are still printed. The 3D model limits (`glb-budget.ts`) stay.

## Acceptance
- [ ] A build of any size passes, for code and other assets. A test that fails without the change covers this.
- [ ] A missing build still exits 2.
- [ ] The docs say there are no limits.
- [ ] `CLAUDE.md` and `docs/GAME-DESIGN.md` say this is a desktop browser game, not a phone game, and `docs/PLAYTEST.md` no longer asks for a phone pass.
- [ ] Gate green.
