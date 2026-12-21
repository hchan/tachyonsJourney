---
id: T-1724
title: Platformer hero drawn as the chapter's cast member, not a box
kind: feature
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/castGlyph.ts, src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/platformer/PlatformerGame.test.ts]
---
## Goal
The platformer player is a plain rectangle. In ch03 it should read as Garry (violet orb 0x8a4dff, small face) and in ch08 as Molly (brown orb 0x9c6b3c carrying a small acorn). Add a tiny pure-drawing helper `castGlyph.ts` (draws an orb with eyes and an optional accessory onto a Phaser Graphics) so Dodge can reuse it later (T-1725).

## Acceptance
- [ ] Fails first: a test in `PlatformerGame.test.ts` asserts the ch03 player is drawn with fill colour 0x8a4dff and the ch08 player with 0x9c6b3c, and that no `fillRect` is used for the player.
- [ ] `castGlyph.ts` exports `drawCastGlyph(g, x, y, r, look)`; `look` = `{ body: number; eyes: 1 | 2; blush?: boolean; acorn?: boolean }`. Graphics calls only, no textures, nothing to dispose beyond the Graphics the scene already owns.
- [ ] Hit box and physics unchanged (existing tests stay green).
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Read `node_modules/phaser/skills/graphics-and-shapes/SKILL.md` first.
- No new test file (castGlyph is covered through PlatformerGame.test.ts). Colours are code, not story text.
