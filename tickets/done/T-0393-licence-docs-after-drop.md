---
id: T-0393
title: Licence docs after T-0092 dropped the music, font and sounds
kind: docs
status: done
chapter: none
size: S
model: sonnet
depends: []
files:
  - docs/ASSET-LICENSES.md
  - docs/RELEASE-CHECKLIST.md
  - tickets/done/T-0089-ch09-ratio-target.md
---

## Goal

T-0092 (merge 869da1f) removed the music track, the Stoney Billy font, the three sound effects and `particle.png` from `public/assets/`. The particle is now drawn at runtime (`src/game/ui/particleTexture.ts`). Docs describe only what exists:
- `docs/ASSET-LICENSES.md`: mark those rows as no longer shipped (still in `legacy/` and git history; see D7). Do not delete the audit facts.
- `docs/RELEASE-CHECKLIST.md`: blockers 2 and 3 are resolved by T-0092 (dropped). Keep D7 OPEN as written.
- `tickets/done/T-0089-ch09-ratio-target.md`: this ticket explicitly allows setting `status: done`. T-0387 (merge 3c4f5db) pinned the 2 : 5 `howToPlay` and removed `ch09.fact.ratio-game`; note that in T-0089.

`CLAUDE.md` still mentions the music and Stoney Billy; it is a shared file and is left to the main session. Do not edit it.

## Acceptance

- No doc claims the removed files ship. D4, D7, D9 and D10 still show as open.
- `corepack pnpm gate` exits 0, including docs-links and `tickets:lint`.
