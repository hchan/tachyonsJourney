# Architecture

Layers, import rules, the Director flow, the mini-game contract, saves and the timing rule. Source of truth: `src/`. Status: current (2026-12-14, T-1059). The 3D side is in [THREE-BRIDGE.md](THREE-BRIDGE.md).

## Layers

| Layer | Path                              | May import                               | Holds                                                                                                        |
| ----- | --------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Core  | `src/core`                        | `src/story` (types and data)             | Pure logic: `contracts.ts`, `progression.ts`, `save.ts`, `timeline.ts`, `rng.ts`, `orbit.ts`, `fusion.ts`    |
| Story | `src/story`                       | Nothing outside `src/story`              | `types.ts` (shared contracts), `chapters/chNN-*.ts`, `chapters/index.ts` (registry), `endings.ts`            |
| Game  | `src/game`                        | Core, story, three                       | Phaser scenes, `Director.ts`, UI (`ui/`), actors, mini-games (`minigames/`)                                  |
| Three | `src/three`                       | `three` (types; the module loads lazily) | `ThreeHost.ts`, `ThreeStage.ts`, `stages/`, `assets/` (`ArtSlot.ts`, `artCatalog.ts`, `GltfAssets.ts`)       |
| Entry | `src/main.ts`, `src/game/boot.ts` | Everything                               | `main.ts` gives `bootGame` the game config; `boot.ts` starts the game, then creates the `Director` and shell |

Readable text is DOM text (`src/game/ui/`), not canvas text. `index.html` stacks `#three-layer` behind `#game`.

## Import rules

| Rule                    | Enforced by                    | What it bans                                                                                                   |
| ----------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| `core-purity`           | `.dependency-cruiser.cjs`      | `src/core` and `src/story` importing `phaser`, `three`, `src/game`, `src/three`                                |
| `no-circular`           | `.dependency-cruiser.cjs`      | Any import cycle in `src/`                                                                                     |
| `no-restricted-imports` | `eslint.config.js`             | Same bans as `core-purity`, at lint time, for `src/core/**` and `src/story/**`                                 |
| Pure modules            | `.claude/rules/core-purity.md` | DOM globals (`window`, `document`, `localStorage`) in core and story; randomness and time come in as arguments |

Never loosen a rule to get green; move the code ([ADR 0005](adr/0005-pure-core.md)). Run them with `corepack pnpm lint` and `corepack pnpm depcruise`.

## Boot and scene list

`src/main.ts` builds a 1280x720 transparent `Phaser.Game` (`Scale.FIT`, centred) with `PHASE1_SCENES` from `src/game/scenes/registry.ts`. Scene keys live in `src/game/scenes/keys.ts` (`SceneKey`); no code uses a raw key string.

| Scene                 | Key                    | Started by                                                                            |
| --------------------- | ---------------------- | ------------------------------------------------------------------------------------- |
| `BootScene`           | `boot`                 | Phaser (first in the list)                                                            |
| `PreloadScene`        | `preload`              | Boot                                                                                  |
| `TitleScene`          | `title`                | Preload, Ending's back button, or Director (`exitToTitle`, after a bonus game)        |
| `StoryScene`          | `story`                | Director (`story` steps)                                                              |
| `BigBangScene`        | `setpiece-bigbang`     | Director (`setpiece` steps)                                                           |
| `WormholeScene`       | `setpiece-wormhole`    | Director (`setpiece` steps)                                                           |
| `TrailerScene`        | `setpiece-trailer`     | The Title's "Watch the trailer" button, through `Director.playTrailer`                |
| `PlaceholderMiniGame` | `minigame-placeholder` | Director (mini-games with no own scene)                                               |
| `FusionGame`          | `minigame-fusion`      | Director (`ch02.game`)                                                                |
| `DodgeGame`           | `minigame-dodge`       | Director (`ch01.game`, `ch11.game`)                                                   |
| `ColourPickGame`      | `minigame-colourpick`  | Director (`ch04.game`)                                                                |
| `ZoneBandGame`        | `minigame-zone`        | Director (`ch05.game`, `ch07.game`)                                                   |
| `TimingRingGame`      | `minigame-timing`      | Director (`ch06.game`)                                                                |
| `RatioMixerGame`      | `minigame-ratio`       | Director (`ch09.game`)                                                                |
| `PlatformerGame`      | `minigame-platformer`  | Director (`ch03.game`, `ch08.game`)                                                   |
| `StringGame`          | `minigame-string`      | Director (`ch12.game`)                                                                |
| `SpinPairGame`        | `minigame-spin`        | Director (`ch01.spin`)                                                                |
| `StarKitchenGame`     | `minigame-kitchen`     | Director (`ch02.kitchen`)                                                             |
| `StarBarcodeGame`     | `minigame-barcode`     | Director (`ch04.barcode`)                                                             |
| `FossilLayersGame`    | `minigame-fossils`     | Director (`ch08.fossils`)                                                             |
| `RedshiftGame`        | `minigame-redshift`    | Director (`ch10.game`); bonus via `Director.playBonus` from Explore (`ch10.redshift`) |
| `ForceGame`           | `minigame-force`       | Director (`ch09.force`)                                                               |
| `ResultScene`         | `result`               | Director (`facts` steps)                                                              |
| `EndingChoiceScene`   | `ending-choice`        | Director (`choice` steps: ch12 `ending-fate`; Ending's "try another")                 |
| `EndingScene`         | `ending`               | Director (end of the registry)                                                        |

`bootGame` (`src/game/boot.ts`) puts the Director in the game registry under `director`. Title's New game calls `director.newGame()`; Continue calls `director.begin()`.

## Director flow

`src/game/Director.ts` is the only code that starts or stops chapter scenes ([ADR 0003](adr/0003-director-registry.md)). It talks to Phaser through a two-method `SceneRunner` (`start`, `stop`), so `Director.test.ts` runs it against a fake.

1. `begin()` loads the save; `newGame()` makes a fresh one that keeps the settings.
2. `current()` (`src/core/progression.ts`) turns the save into a `Progress`: a step in a chapter, or an ending.
3. The Director stops the running scene and starts the scene for the step kind (`sceneForStep`). A mini-game id listed in `miniGameScenes` gets its own scene; others get the placeholder.
4. The scene gets `StepSceneData` (`onDone`) or `DirectorMiniGameData` (`init`, `onFinish`) and calls the callback once. A won mini-game calls `onFinish` only when the child presses Keep going; a skip calls it at once.
5. `next()` moves the save on, the Director writes it, then shows the next step. So a won step is saved only on that press.

Every `show()` bumps a token, so a late or repeated callback from an old scene is ignored. A missing chapter id goes to the ending rather than trapping the player. Chapter content is data: [story/CHAPTERS.md](story/CHAPTERS.md), [ADR 0006](adr/0006-story-as-data.md).

## Mini-game contract

`src/game/minigames/MiniGameScene.ts` ([ADR 0004](adr/0004-minigame-contract.md)). A subclass implements `build()` and `resetAttempt()` and calls `win()`, `fail()`, `retry()` or `skip()`.

| Rule                                                                                   | Where                                                    |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| No game over: outcomes are `won` or `skipped` only                                     | `MiniGameFlow`, `MiniGameResult` in `src/story/types.ts` |
| Skip is offered after `FAILS_BEFORE_SKIP` (2) failed attempts                          | `src/core/contracts.ts`                                  |
| A result is reported at most once, by `onFinish` and the `minigame-finish` scene event | `MiniGameFlow`                                           |
| A win is held, with no timer, until Keep going is pressed; a skip is reported at once  | `MiniGameFlow.release`, `keepGoing()`                    |
| A mini-game never calls the Director and never writes saves                            | Base class; review                                       |
| Shutdown drops a held win and removes tracked DOM nodes, cleanups, timers and tweens   | `MiniGameScene.onShutdown`                               |

`MiniGameInit` (chapter id, spec, difficulty, reduced motion, seed) comes from `miniGameInit()` in `src/core/contracts.ts`. A per-game doc is [MINIGAMES.md](MINIGAMES.md).

## Saves

`src/core/save.ts` is pure and takes a `StorageLike` (`window.localStorage` in `boot.ts`, a Map fake in tests). Key: `tachyons-journey.save`. Loading never throws: an unusable save becomes a fresh save, and an unknown chapter id in a current-version save resumes at the first unfinished chapter (v0 and v1 saves with an unknown id still start fresh; see [SAVE-FORMAT.md](SAVE-FORMAT.md)). A full storage never blocks play. The schema doc is [SAVE-FORMAT.md](SAVE-FORMAT.md). The Fact book is in [FACT-BOOK.md](FACT-BOOK.md).

## Timing rule

Motion is a function of time or a tween, never a per-frame increment (a legacy bug, issue 13 in [legacy/KNOWN-ISSUES.md](legacy/KNOWN-ISSUES.md)).

- Scenes use Phaser tweens and `this.time` events; both are removed on shutdown.
- Scripted sequences use `timeline()` in `src/core/timeline.ts`, fed elapsed ms (`BigBangScene`).
- Orbits use `orbitPoint(centre, tMs, tilt)` in `src/core/orbit.ts` (`Hydrogen` actor); 3D stages get `(timeMs, deltaMs)` from Phaser's loop.
- Randomness is seeded (`mulberry32` in `src/core/rng.ts`, `MiniGameInit.seed`) so tests repeat.

## Teardown

Every scene registers a `shutdown` handler that removes its listeners, timers, tweens and DOM nodes, and must survive two restarts without double-registering. Rules: `.claude/rules/three-render.md`. 3D disposal: [THREE-BRIDGE.md](THREE-BRIDGE.md). An `ArtSlot` registers itself with its stage, so stage disposal also stops its load timer.

## Decisions

[ADR 0001](adr/0001-stack.md) stack, [0002](adr/0002-two-canvases.md) two canvases, [0003](adr/0003-director-registry.md) Director and registry, [0004](adr/0004-minigame-contract.md) mini-game contract, [0005](adr/0005-pure-core.md) pure core, [0006](adr/0006-story-as-data.md) story as data.
