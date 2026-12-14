---
id: T-0835
title: Re-point tickets that depend on dropped T-0080, T-0113, T-0116
kind: process
status: done
chapter: none
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [tickets/done/T-0046-minigame-kits.md, tickets/T-0054-bonus-force.md, tickets/T-0119-art-smoke-acorn.md]
---
## Goal
No live ticket should depend on a dropped one. (T-0080 was replaced by minigameMap/lazyScenes routing, T-0141; T-0113 by T-0165; T-0116 by T-0491.)
## Acceptance
- [ ] Before: `grep -lE 'depends:.*T-0(080|113|116)' tickets/T-0046* tickets/T-0054* tickets/T-0119*` lists 3 files; afterwards 0. `corepack pnpm tickets:lint` no longer warns about them.
- [ ] T-0046 becomes `dropped`, with a dated note that kits T-0047 to T-0053 are done and T-0054 now has no parent.
- [ ] T-0054: `parent: none`, `depends: [T-0025, T-0081]`, and `files` also lists `src/game/scenes/minigameMap.ts`, `src/game/scenes/keys.ts`, `src/game/scenes/lazyScenes.ts`. It stays `draft`.
- [ ] T-0119: `depends: [T-0111, T-0114, T-0115, T-0118, T-0165, T-0491]`. Its GLB path follows the `modelManifest.ts` layout (`public/assets/models/ch08-<slug>/acorn.glb`). It stays `blocked` (needs the owner at the PC).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Check the exact filenames with `ls tickets/T-0046* tickets/T-0054* tickets/T-0119*` first. Change only the fields named above; each status change gets a dated note (2026-12-01) in the body. This is an explicit exception to "builders never edit ticket status": the main session asked for it.
