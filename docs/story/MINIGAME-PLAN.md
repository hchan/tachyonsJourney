# Mini-game plan

Scope: which scene plays each chapter's mini-game, which ticket builds it, how it is wired, and the build order. Source: chapter data in `src/story/chapters/`, [CHAPTERS.md](CHAPTERS.md), tickets T-0046..T-0054 and T-0082..T-0089. Status: every chapter is wired to its own scene in `src/game/scenes/minigameMap.ts` (`MINIGAME_SCENES`), and `src/game/scenes/lazyScenes.ts` loads each scene class on first use; a chapter without a wired scene would run `PlaceholderMiniGame`, so the whole 1-12 path is already playable (the walkthrough test checks this).
Items marked `(planned)` do not exist yet.

## Chapter table

| Chapter | Mini-game id | Family | Scene key | Kit / game ticket | Status |
|---|---|---|---|---|---|
| `ch01-she-said-yes` | `ch01.game` | dodge | `minigame-dodge` | T-0047 (kit + ch01 config) | built, wired |
| `ch02-lost-and-alone` | `ch02.game` | tap-sync | `minigame-fusion` | T-0014, T-0082 (on the `MiniGameScene` base class) | built, wired |
| `ch03-birth-of-gamma-ray` | `ch03.game` | platformer | `minigame-platformer` | T-0050 (kit + ch03 config) | built, wired |
| `ch04-escape-into-the-vacuum` | `ch04.game` | colour-pick | `minigame-colourpick` | T-0051 | built, wired |
| `ch05-goldilocks-zone` | `ch05.game` | zone-hold | `minigame-zone` | T-0049 (kit + ch05 config) | built, wired |
| `ch06-circle-of-life` | `ch06.game` | timing-ring | `minigame-timing` | T-0048 | built, wired |
| `ch07-a-planet-called-earth` | `ch07.game` | zone-hold | `minigame-zone` | push mode in the zone scene (T-0084 dropped, built with T-0049) | built, wired |
| `ch08-dinosaurs-to-mammals` | `ch08.game` | platformer | `minigame-platformer` | T-0085 (sideways config on T-0050) | built, wired |
| `ch09-smartest-man` | `ch09.game` | ratio-mixer | `minigame-ratio` | T-0052 (T-0089 settled the target) | built, wired |
| `ch09-smartest-man` | `ch09.force` | force-push | `minigame-force` | T-0054 (T-1528 to T-1531) | built, wired |
| `ch10-the-runaway-galaxies` | `ch10.game` | redshift-sort | `minigame-redshift` | T-0087 (Redshift Ruler); chapter story T-0040 | built, wired (approved chapter) |
| `ch11-war-within-the-universe` | `ch11.game` | dodge | `minigame-dodge` | receding-star config in the dodge scene (T-0083 dropped, built with T-0047) | built, wired |
| `ch12-you-found-me` | `ch12.game` | follow-string | `minigame-string` | T-0086 (2D v0); T-0053 (wormhole set-piece) | built, wired |

## Wiring

- `MINIGAME_SCENES` in `src/game/scenes/minigameMap.ts` maps each mini-game id to a `SceneKey`. An id not listed uses the placeholder.
- `LAZY_SCENE_LOADERS` in `src/game/scenes/lazyScenes.ts` dynamically imports each scene class on first use, one chunk each.
- The scene keys are in `src/game/scenes/keys.ts`. The Director routes by mini-game id and does not change when a game is added.
- One scene per kit. A kit's second chapter is a config row or mode picked from the chapter id, not a second scene.
- The catalogue plan (T-0080, the catalogue and entry files) was dropped; `minigameMap.ts` and `lazyScenes.ts` replaced it.

| Scene folder | Scene key | Scene class | Mini-game ids |
|---|---|---|---|
| `fusion/` | `SceneKey.Fusion` | `FusionGame` | `ch02.game` |
| `dodge/` | `SceneKey.Dodge` | `DodgeGame` | `ch01.game`, `ch11.game` |
| `platformer/` | `SceneKey.Platformer` | `PlatformerGame` | `ch03.game`, `ch08.game` |
| `colourpick/` | `SceneKey.ColourPick` | `ColourPickGame` | `ch04.game` |
| `zone/` | `SceneKey.Zone` | `ZoneBandGame` | `ch05.game`, `ch07.game` |
| `timing/` | `SceneKey.Timing` | `TimingRingGame` | `ch06.game` |
| `ratio/` | `SceneKey.Ratio` | `RatioMixerGame` | `ch09.game` |
| `force/` | `SceneKey.Force` | `ForceGame` | `ch09.force` |
| `string/` | `SceneKey.StringPath` | `StringGame` | `ch12.game` |
| `redshift/` | `SceneKey.Redshift` | `RedshiftGame` | `ch10.game`, `ch10.redshift` |

Four extra mini-games are steps in their chapters: `ch02.kitchen` (scene `kitchen`, `SceneKey.Kitchen`), `ch04.barcode` (`SceneKey.Barcode`), `ch08.fossils` (`SceneKey.Fossils`, played before `ch08.game`) and `ch09.force` (`SceneKey.Force`, played after `ch09.game`). Only `ch10.redshift` is bonus-only. The dev `startMiniGame` entry opens a chapter's first mini-game step.

The `redshift` scene serves both `ch10.game` and the bonus `ch10.redshift`.

## Kind-safety (built, T-0081)

Every game reports a miss through `MiniGameScene.missed()`. It shows the shared attempt panel (`src/game/minigames/attemptPanel.ts`) as DOM text: the chapter's `hint` and Retry from the first miss, and "Skip for now" from the second (`skipOffered`). There is no game over and no losing wording. ch12 cannot fail at all.

## Build status

Built and wired: ch01 to ch12 (T-0047 to T-0052, T-0082, T-0085, T-0086; T-0083 and T-0084 were dropped and their configs built inside the dodge and zone scenes).

- ch09: the mixer is built (T-0052). The scene and the chapter data both use 2 : 5. T-0089 settled the target.
- ch12: the 2D follow-the-string game is built (T-0086). The wormhole set-piece (T-0053) is built.
- ch10: the Redshift Ruler is wired (T-0087); the chapter is approved by the owner (2026-12-17, T-1510).
- All other chapters (ch01 to ch09, ch11, ch12) were approved by the owner 2026-12-19 (T-1663).
- ch09: Use the Force is built and wired as `ch09.force`, after the mixer (T-0054, built by T-1528 to T-1531).
