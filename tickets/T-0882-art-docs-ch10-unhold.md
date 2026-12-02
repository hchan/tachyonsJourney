---
id: T-0882
title: Art docs still say ch10 and Ingrid are on hold until T-0040
kind: docs
status: ready
chapter: ch10
parent: T-0040
priority: normal
size: S
model: sonnet
depends: [T-0820, T-0860]
files: [docs/art/ASSET-LIST.md, docs/art/STYLE-BIBLE.md, docs/art/GPU-ART.md, docs/MINIGAMES.md, docs/GAME-DESIGN.md, docs/story/CAST.md]
---
## Goal
T-0040 is closed (ch10 is a draft, Ingrid speaks in it). Update ASSET-LIST.md:24,55, STYLE-BIBLE.md:27 and GPU-ART.md:40, which still say "on hold until T-0040 / do not make". Keep owner approval of the draft as the gate for making art.
Widened by the main session (2026-12-01):
- GPU-ART.md:127 still says art-job.ts is planned; it exists (T-0491), not yet run on the PC. GPU-ART.md:129: the stage scripts live at `tools/gpu/stages/<stage>.py`; keep `(planned)` only for the real PC run. GPU-ART.md:207-208: T-0117/T-0118 statuses must match their ticket files.
- MINIGAMES.md:82 cites T-0812, which is not a ticket; use T-0040.
- GAME-DESIGN.md (~53) and story/CAST.md (~16) say drawing Ingrid's look is `(planned)`. T-0860 landed: ChapterStage now draws every cast member as a CastOrb with its look (`src/three/stages/ChapterStage.ts`). Describe it as built (procedural look; final AI art still planned).
## Acceptance
- [ ] Before: `grep -rn "T-0812" docs` and `grep -n "on hold" docs/art/*.md` print lines; afterwards the first prints none outside SCIENCE-NOTES (another ticket fixes that) and no doc says ch10 is a placeholder or points at T-0040 as open.
- [ ] `corepack pnpm gate` exits 0 (docs-planned included).
## Notes / DO NOT
Never write the GPU PC's host, IP, user or alias; use `<gpu-host-alias>`; run `node tools/ci/pc-secrets.ts`. Do not edit SCIENCE-NOTES.md (T-0850 has it).
