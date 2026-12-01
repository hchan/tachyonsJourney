# Mini-game plan

Scope: which scene plays each chapter's mini-game, which ticket builds it, how it is wired, and the build order. Source: chapter data in `src/story/chapters/`, [CHAPTERS.md](CHAPTERS.md), tickets T-0046..T-0054 and T-0080..T-0089. Status: every chapter except ch10 is wired to its own scene in `src/game/scenes/minigameMap.ts` (`MINIGAME_SCENES`), and `src/game/scenes/lazyScenes.ts` loads each scene class on first use; chapters without a wired scene (ch10) run `PlaceholderMiniGame`, so the whole 1-12 path is already playable (the walkthrough test checks this). Everything else here is `(planned)`.

## Chapter table

| Chapter | Mini-game id | Family | Scene key | Kit / game ticket | Status |
|---|---|---|---|---|---|
| `ch01-she-said-yes` | `ch01.game` | dodge | `minigame-dodge` | T-0047 (kit + ch01 config) | built, wired |
| `ch02-lost-and-alone` | `ch02.game` | tap-sync | `minigame-fusion` | T-0014 (done); T-0082 moves it onto the base class | built, wired |
| `ch03-birth-of-gamma-ray` | `ch03.game` | platformer | `minigame-platformer` | T-0050 (kit + ch03 config) | built, wired |
| `ch04-escape-into-the-vacuum` | `ch04.game` | colour-pick | `minigame-colourpick` | T-0051 | built, wired |
| `ch05-goldilocks-zone` | `ch05.game` | zone-hold | `minigame-zone` | T-0049 (kit + ch05 config) | built, wired |
| `ch06-circle-of-life` | `ch06.game` | timing-ring | `minigame-timing` | T-0048 | built, wired |
| `ch07-a-planet-called-earth` | `ch07.game` | zone-hold | `minigame-zone` | T-0084 (push mode on T-0049) | built, wired |
| `ch08-dinosaurs-to-mammals` | `ch08.game` | platformer | `minigame-platformer` | T-0085 (sideways config on T-0050) | built, wired |
| `ch09-smartest-man` | `ch09.game` | ratio-mixer | `minigame-ratio` | T-0089 (target), then T-0052 | built, wired |
| `ch10-the-runaway-galaxies` | `ch10.game` | placeholder | `minigame-placeholder` | T-0087 (Redshift Ruler), blocked on T-0040 | placeholder |
| `ch11-war-within-the-universe` | `ch11.game` | dodge | `minigame-dodge` | T-0083 (receding-star config on T-0047) | built, wired |
| `ch12-you-found-me` | `ch12.game` | follow-string | `minigame-string` | T-0086 (2D v0), later T-0053 (3D + wormhole) | built, wired |
| bonus (no chapter) | none | none | `minigame-force` not reserved | T-0054 | idea, not wired |

## Wiring

Built today: `MINIGAME_SCENES` in `minigameMap.ts` maps each mini-game id to a `SceneKey` (ids not listed use the placeholder), and `LAZY_SCENE_LOADERS` in `lazyScenes.ts` dynamically imports each scene class. The scene folders are `src/game/minigames/<kit>/` (`dodge`, `colourpick`, `zone`, `timing`, `ratio`, `platformer`, `string`, `fusion`) with no `entry.ts` files. The rest of this section is `(planned)`: T-0080 and the `import.meta.glob` catalogue do not exist, and the flight kit is named `dodge` in code.

- T-0080 is the only ticket that edits `src/game/scenes/keys.ts`, `src/game/scenes/registry.ts` and `src/main.ts` for mini-games. It adds every key in the table above at once and replaces the hand-written `{ 'ch02.game': SceneKey.Fusion }` map with `MINIGAME_SCENE_MAP`.
- `src/game/minigames/catalogue.ts` finds every `src/game/minigames/<kit>/entry.ts` through `import.meta.glob`. Each entry exports `MINIGAME_ENTRY = { sceneKey, scene, miniGameIds }`.
- So a game ticket wires itself inside its own folder. Example: `flight/entry.ts` lists `['ch01.game']` (T-0047), and T-0083 adds `'ch11.game'`.
- `Director.ts` does not change. Its `miniGameScenes` option already routes by mini-game id, and an unknown id falls back to the placeholder.
- One scene per kit. A kit's second chapter is a config row picked from `init.chapterId`, not a second scene.

| Entry file | Scene key | Mini-game ids |
|---|---|---|
| `fusion/entry.ts` | `SceneKey.Fusion` | `ch02.game` |
| `flight/entry.ts` | `SceneKey.Flight` | `ch01.game`, `ch11.game` |
| `platformer/entry.ts` | `SceneKey.Platformer` | `ch03.game`, `ch08.game` |
| `colourpick/entry.ts` | `SceneKey.ColourPick` | `ch04.game` |
| `zone/entry.ts` | `SceneKey.Zone` | `ch05.game`, `ch07.game` |
| `timing/entry.ts` | `SceneKey.Timing` | `ch06.game` |
| `ratio/entry.ts` | `SceneKey.Ratio` | `ch09.game` |
| `redshift/entry.ts` | `SceneKey.Redshift` | `ch10.game` (after T-0040) |
| `string/entry.ts` | `SceneKey.StringPath` | `ch12.game` |

## Kind-safety (planned, T-0081)

Every game reports a miss through `MiniGameScene.missed()`. It shows the shared attempt panel as DOM text: the chapter's `hint` and Retry from the first miss, and "Skip for now" from the second (`skipOffered`). There is no game over and no losing wording. ch12 cannot fail at all.

## Build order

The game stays playable after every merge, because an unwired chapter keeps the placeholder.

1. **Wave 0 (in parallel):** T-0080 wiring, T-0081 attempt panel and T-0089 ch09 target (needs the owner's answer). Their files do not overlap.
2. **Wave 1 (after T-0080 and T-0081, all in parallel, disjoint folders):**
   - T-0047 ch01
   - T-0050 ch03
   - T-0051 ch04
   - T-0049 ch05
   - T-0048 ch06
   - T-0086 ch12 v0
   - T-0082 fusion port
   - T-0088 dev jump (it edits `main.ts`, so it must not run alongside T-0080)

   Chapters 1 and 12 come first: the path then opens and closes on real games.
3. **Wave 2 (each after its kit):**
   - T-0083 ch11 (after T-0047)
   - T-0084 ch07 (after T-0049)
   - T-0085 ch08 (after T-0050)
   - T-0052 ch09 (after T-0089)
4. **Later:** T-0087 ch10 (after T-0040 is approved), T-0053 3D string and wormhole (L, split it before building), T-0054 bonus.
