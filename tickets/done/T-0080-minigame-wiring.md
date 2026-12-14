---
id: T-0080
title: Wire every mini-game through one self-registering catalogue
kind: feature
status: dropped
chapter: all
parent: T-0046
size: M
model: sonnet
depends: []
files: [src/game/minigames/catalogue.ts, src/game/minigames/catalogueTable.ts, src/game/minigames/catalogueTable.test.ts, src/game/minigames/fusion/entry.ts, src/game/scenes/keys.ts, src/game/scenes/registry.ts, src/main.ts]
---
## Goal
This is the ONLY ticket that edits `keys.ts`, `scenes/registry.ts` and `main.ts` for mini-games. After it lands, a game ticket wires itself by adding `src/game/minigames/<kit>/entry.ts` inside its own folder, so game builders never touch a shared file.

1. `catalogueTable.ts` (no Phaser value imports, type-only is fine):
   `export interface MiniGameEntry { readonly sceneKey: SceneKey; readonly scene: Phaser.Types.Scenes.SceneType; readonly miniGameIds: readonly string[] }`
   and a pure `buildCatalogue(entries)` returning `{ scenes, miniGameScenes: Record<string, SceneKey> }`. It throws on a duplicate mini-game id or a duplicate scene key.
2. `catalogue.ts`: `import.meta.glob<{ MINIGAME_ENTRY: MiniGameEntry }>('./*/entry.ts', { eager: true })`, then `buildCatalogue`. Exports `MINIGAME_SCENES` and `MINIGAME_SCENE_MAP`.
3. `fusion/entry.ts`: `{ sceneKey: SceneKey.Fusion, scene: FusionGame, miniGameIds: ['ch02.game'] }`.
4. `keys.ts`: add every planned key now (string constants only, so no later ticket edits this file):
   `Flight: 'minigame-flight'`, `Platformer: 'minigame-platformer'`, `ColourPick: 'minigame-colourpick'`, `Zone: 'minigame-zone'`, `Timing: 'minigame-timing'`, `Ratio: 'minigame-ratio'`, `Redshift: 'minigame-redshift'`, `StringPath: 'minigame-string'`.
5. `scenes/registry.ts`: drop the explicit `FusionGame` import and spread `...MINIGAME_SCENES` after `PlaceholderMiniGame`. Boot stays first.
6. `main.ts`: `{ miniGameScenes: MINIGAME_SCENE_MAP }` replaces the hand-written `'ch02.game'` map. Keep the `?scene=fusion` shortcut.

The full id-to-key table is in `docs/story/MINIGAME-PLAN.md`. An id with no entry falls back to `SceneKey.MiniGame` (the placeholder), as the Director already does.

## Acceptance
- [ ] `catalogueTable.test.ts`: maps ids to keys, throws on a duplicate id, throws on a duplicate key. It fails before the change (the module is missing).
- [ ] `corepack pnpm gate` passes; `?scene=fusion` and Title -> ch02 still reach the fusion game in `dev`.
- [ ] The walkthrough test still passes unchanged.

## Notes / DO NOT
- Do not edit `Director.ts`: its `miniGameScenes` option already does the routing.
- If the eager glob trips the `no-circular` depcruise rule, fix the import direction (entry files import the scene and `keys.ts`, never `catalogue.ts`). Do not relax the rule.

## Plan notes (2026-11-30, supersedes conflicting text above)
Superseded: minigameMap.ts + lazyScenes.ts (T-0141) do the routing; ch07 ZoneBand and ch11 Dodge are built.
