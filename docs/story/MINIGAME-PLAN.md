# Mini-game plan

Scope: which scene plays each chapter's mini-game, which ticket builds it, how it is wired, and the build order. Source: chapter data in `src/story/chapters/`, [CHAPTERS.md](CHAPTERS.md), tickets T-0046..T-0054 and T-0082..T-0089. Status: every chapter except ch10 is wired to its own scene in `src/game/scenes/minigameMap.ts` (`MINIGAME_SCENES`), and `src/game/scenes/lazyScenes.ts` loads each scene class on first use; chapters without a wired scene (ch10) run `PlaceholderMiniGame`, so the whole 1-12 path is already playable (the walkthrough test checks this). Items marked `(planned)` do not exist yet.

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
| `ch09-smartest-man` | `ch09.game` | ratio-mixer | `minigame-ratio` | T-0052 (T-0089, the target decision, is still a draft) | built, wired |
| `ch10-the-runaway-galaxies` | `ch10.game` | placeholder | `minigame-placeholder` | T-0087 (Redshift Ruler, blocked on T-0040) `(planned)` | placeholder |
| `ch11-war-within-the-universe` | `ch11.game` | dodge | `minigame-dodge` | receding-star config in the dodge scene (T-0083 dropped, built with T-0047) | built, wired |
| `ch12-you-found-me` | `ch12.game` | follow-string | `minigame-string` | T-0086 (2D v0); T-0053 (3D + wormhole) is a draft `(planned)` | built (2D), wired |
| bonus (no chapter) | none | none | - | T-0054 (draft) `(planned)` | not built, not wired |

## Wiring

- `MINIGAME_SCENES` in `src/game/scenes/minigameMap.ts` maps each mini-game id to a `SceneKey`. An id not listed (ch10) uses the placeholder.
- `LAZY_SCENE_LOADERS` in `src/game/scenes/lazyScenes.ts` dynamically imports each scene class on first use, one chunk each.
- The scene keys are in `src/game/scenes/keys.ts`. The Director routes by mini-game id and does not change when a game is added.
- One scene per kit. A kit's second chapter is a config row or mode picked from the chapter id, not a second scene.
- The catalogue plan (T-0080, `catalogue.ts`, `entry.ts` files) was dropped; `minigameMap.ts` and `lazyScenes.ts` replaced it.

| Scene folder | Scene key | Scene class | Mini-game ids |
|---|---|---|---|
| `fusion/` | `SceneKey.Fusion` | `FusionGame` | `ch02.game` |
| `dodge/` | `SceneKey.Dodge` | `DodgeGame` | `ch01.game`, `ch11.game` |
| `platformer/` | `SceneKey.Platformer` | `PlatformerGame` | `ch03.game`, `ch08.game` |
| `colourpick/` | `SceneKey.ColourPick` | `ColourPickGame` | `ch04.game` |
| `zone/` | `SceneKey.Zone` | `ZoneBandGame` | `ch05.game`, `ch07.game` |
| `timing/` | `SceneKey.Timing` | `TimingRingGame` | `ch06.game` |
| `ratio/` | `SceneKey.Ratio` | `RatioMixerGame` | `ch09.game` |
| `string/` | `SceneKey.StringPath` | `StringGame` | `ch12.game` |

A `redshift` scene for `ch10.game` is `(planned)` (T-0087, after T-0040). There is no scene key for it yet.

## Kind-safety (built, T-0081)

Every game reports a miss through `MiniGameScene.missed()`. It shows the shared attempt panel (`src/game/minigames/attemptPanel.ts`) as DOM text: the chapter's `hint` and Retry from the first miss, and "Skip for now" from the second (`skipOffered`). There is no game over and no losing wording. ch12 cannot fail at all.

## Build status

Built and wired: ch01 to ch09, ch11 and ch12 (T-0047 to T-0052, T-0082, T-0085, T-0086; T-0083 and T-0084 were dropped and their configs built inside the dodge and zone scenes).

- ch09: the mixer is built (T-0052). The scene and the chapter data both use 2 : 5. T-0089 (settle the target) is still a draft ticket, so the owner has not formally signed the target off.
- ch12: the 2D follow-the-string game is built (T-0086). The 3D string and wormhole (T-0053, size L, draft) is `(planned)`.
- ch10: placeholder until the chapter is written (T-0040, draft) and T-0087 is built `(planned)`.
- Bonus Use the Force (T-0054, draft) is `(planned)`.
