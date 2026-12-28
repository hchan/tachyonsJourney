---
id: T-new
title: README still says the ch01 dodge game has asteroids; it has hot clumps
kind: docs
status: draft
chapter: ch01
parent: none
priority: low
size: S
model: haiku
depends: []
files: [README.md]
---

## Goal

T-2030 corrected the ch01 dodge references in `docs/story/CHAPTERS.md`, `docs/art/ASSET-LIST.md` and `docs/art/GPU-ART.md`. The top-level `README.md` still describes the ch01 dodge game as asteroids at line 32 ("Dodge asteroids as you try to keep up with the Girl Tachyon"). The game draws hot clumps there (`drawClump` in `src/game/minigames/dodge/DodgeGame.ts`, T-1949). Change that line to name the hot clumps, and keep ch11 (line 196, "Navigate past asteroids") as it is.

## Acceptance

- [ ] README.md does not say the ch01 dodge game has asteroids; ch11 keeps them.

## Notes / DO NOT

- Docs only. Story text in `src/story/` is not part of this ticket; check it against the README wording before changing either.
- README.md is the story spec: confirm the owner's wording before changing it if it reads as a story decision.
