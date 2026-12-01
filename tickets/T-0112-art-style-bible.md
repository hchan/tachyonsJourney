---
id: T-0112
title: Style bible, per-chapter asset list and an art-director agent
kind: docs
status: review
chapter: all
parent: T-0043
size: S
model: sonnet
depends: []
files: [docs/art/STYLE-BIBLE.md, docs/art/ASSET-LIST.md, .claude/agents/art-director.md]
---
## Goal
Expand section 2 of `docs/art/GPU-ART.md` into two docs and one reviewer agent.

- `STYLE-BIBLE.md`: shape language, palette with hex values per character (Tachyon yellow from the legacy sprite, Garry violet then green, Ingrid red-orange, Harry and Helen pale blue), face rules (one big eye for Tachyon as in `public/assets/img/spritemap/tachyonWatching.png`), lighting, outline rule, camera for concepts, accessibility (no large saturated red, readable at 128 px), prompt template with a fixed negative prompt, and the forbidden list (living artists, studios, franchises, brands, other people's pictures, real-person likeness including Einstein).
- `ASSET-LIST.md`: one row per asset per chapter with route (procedural, face sheet, mesh, sprite), tier (hero or prop), frames or expressions needed, and status `(planned)`. Ingrid stays "on hold until T-0040".
- `art-director.md`: an agent that reviews candidate images or renders against the style bible and the kids' safety rules, and answers keep or reject with reasons. It never approves on the owner's behalf.

## Acceptance
- [ ] `docs-links` CI is green for the new docs (relative links resolve).
- [ ] Every cast member in `docs/story/CAST.md` and every procedural object in GPU-ART section 2 has a row in `ASSET-LIST.md`.
- [ ] `science-fact-checker` run on the dinosaur and ch08 rows (era, feathers), result noted in the PR body.
- [ ] Owner approves the palette and the Tachyon face rules (then the main session sets done).

## Notes / DO NOT
- Docs describe only what exists; everything here is `(planned)`.
- Do not edit `docs/art/GPU-ART.md` or `docs/story/*`.
