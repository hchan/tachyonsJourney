---
id: T-0092
title: Drop or replace the unlicensed music, Stoney Billy font, sound effects and particle
kind: task
status: ready
chapter: all
parent: T-0090
size: M
model: sonnet
depends: []
files: [src/game/assets.ts, src/game/ui/fonts.ts, src/game/ui/ui.test.ts, src/game/scenes/setpieces/BigBangScene.ts, src/game/licenses.test.ts, public/assets/LICENSES.md, public/assets/music/loving-everything-i-find.mp3, public/assets/fonts/STONB___.TTF, public/assets/sound/explosion.mp3, public/assets/sound/mediumExplosion.ogg, public/assets/sound/tachyonScreaming.ogg, public/assets/effects/particle.png]
---
## Goal
Blocked on owner decisions D1 to D3 in `docs/RELEASE-CHECKLIST.md`. For each file below,
the owner picks one: CLEAR (licence proven: this ticket only updates its row), REPLACE
(owner supplies a file with a known licence, e.g. CC0 or OFL), or DROP.

| File | Default if the owner does not answer |
|---|---|
| `music/loving-everything-i-find.mp3` | DROP: the Big Bang `music` cue plays nothing |
| `fonts/STONB___.TTF` | DROP: Big Bang text uses `displayFontStack()` |
| `sound/*.mp3`, `sound/*.ogg` (3 files) | DROP: cues play nothing |
| `effects/particle.png` | REPLACE with a texture drawn at runtime (Phaser Graphics `generateTexture`) |

A dropped key leaves the manifest (`assets.ts`) and every caller degrades silently: no
missing-key console error, no crash, the Big Bang still finishes.

## Acceptance
- [ ] `src/game/licenses.test.ts` no longer expects the music and `STONB___.TTF` to be
  UNKNOWN; it now asserts that no row for a REPLACEd or DROPped file is `UNKNOWN` (fails
  before the change).
- [ ] Every remaining or new file has a `LICENSES.md` row with source, author, licence id
  and URL; a runtime-made texture needs no row.
- [ ] `corepack pnpm gate` exits 0; the walkthrough test still passes.
- [ ] `a11y-ux-reviewer` is clean on the Big Bang font change.

## Notes / DO NOT
- Delete dropped binaries with `git rm`; do not leave them under `public/`.
- Do not touch `docs/ASSET-LICENSES.md` (T-0095) or the Credits scene (T-0059).
- Unlicensed files stay in `legacy/` and in git history: see owner decision D7.
- Read `node_modules/phaser/skills/text/SKILL.md` before the font change.

## Owner decision (2026-12-01)
D1 to D3 are answered: use the DROP/REPLACE defaults in the table above.
