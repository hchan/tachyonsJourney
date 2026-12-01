Covers defects and quirks of the libGDX prototype and of `README.md` that the rewrite must not copy. Source of truth: the Java under `legacy/core/src/` and `README.md`, each claim checked against the code. Status: static reading only; nothing was built or run (the prototype is reference only).

Related: [LEGACY-SPEC.md](LEGACY-SPEC.md), [MIGRATION.md](MIGRATION.md).

## Flow and state

| # | Defect | Where | Rewrite rule |
|---|---|---|---|
| 1 | `BlackHoleScreen` transitions to a new `BlackHoleScreen` when the sprite exits: the trailer loops forever on the last screen. | `BlackHoleScreen.render` | The flow comes from the Director and registry and ends somewhere defined. |
| 2 | `create()` starts at `SpaceScreen`; the `TitleScreen` line is commented out, so a normal start skips Title, BigBang and the intro. | `TachyonsJourneyGame.create` | Start at Title. |
| 3 | `startEventOnce` keeps names in a static set that is never cleared: the BigBang music (`hasMusicStarted`) and scream (`tachyonScreamingSound`) play only the first time per process. | `GameUtil`, `BigBangScreen` | State lives in the scene; a replay behaves like the first play. |
| 4 | Static singletons (`game`, `assetManager`, `disposeScreen`, `FontHelper.cache`) tie all screens together. | `TachyonsJourneyGame`, `FontHelper` | Scene-owned state. |
| 5 | The same Tachyon glide code is pasted into four screens. | Cosmic, Journey, Space, BlackHole | One shared helper. |
| 6 | `BlankScreen`, `HydrogenPairSprite` and `SpritePlus` are never used; Tangerine fonts, `arial-15` and `badlogic.jpg` are unreferenced by code. | `legacy/` | Do not port. |

## Memory and disposal

| # | Defect | Where | Rewrite rule |
|---|---|---|---|
| 7 | Per-frame allocations: a `new Sprite` every frame in five screens, string-concatenated logging every frame (about six calls per frame in BigBang), `new FontParam` per caption lookup. | screens, `BaseScreen.getFont` | Create once in `create`; no logging in hot paths. |
| 8 | Double dispose: `Game.setScreen` calls `hide()`, which calls `dispose()`, and the next `render()` calls `disposeScreen.dispose()` again inside a `try` with an empty `catch`. | `BaseScreen.hide`, `TachyonsJourneyGame.render` | One owner, one disposal on `shutdown`. |
| 9 | BigBang and CosmicInflation dispose particle effects that the `AssetManager` still owns. | `BigBangScreen.dispose`, `CosmicInflationScreen` | Emitters belong to the scene that makes them. |
| 10 | `new Texture(...)` in the sprite classes and `new ModelBatch()` per screen are never disposed; `JourneyAcrossTimeScreen.show` calls `super.show()` twice, leaking a `SpriteBatch`. | `sprite/*`, `BlackHoleScreen`, `SpaceScreen`, `JourneyAcrossTimeScreen` | Tests assert `renderer.info.memory` returns to baseline. |
| 11 | `assetManager.finishLoading()` is called every frame in `render()`. | `TachyonsJourneyGame.render` | Load once in Preload. |
| 12 | `FontHelper` mutates a cached shared `BitmapFont` scale on every `getFont`, and generates fonts by doubling the size until the text is wider than the screen. | `BaseScreen`, `FontHelper` | DOM text and CSS. |

## Rendering and animation

| # | Defect | Where | Rewrite rule |
|---|---|---|---|
| 13 | Space scales both models by 1.005 every frame forever (x1.35 per second, no cap); BlackHole does `scl(1, 1, 1.005)` every frame the same way. | `SpaceScreen`, `BlackHoleScreen` | Bounded tween with an end value. |
| 14 | Space adds a new `DirectionalLight` to the environment every frame (an ever-growing list) and resets ambient to 0.8 every frame, overriding the 0.4 set in `show()`. | `SpaceScreen.render` | Create lights once. |
| 15 | `TachyonWatching` uses `getKeyFrame((int)(ms/1000) % 4, true)`: the seconds value is treated as a time, so frame indices come out 0, 10, 20, 30 modulo 4, and only frames 0 and 2 ever show. | four screens | Play the 4-frame animation by key. |
| 16 | `BigBangScreen` declares its own `stateTime` that is never updated, so `TachyonScreaming` is stuck on frame 0. | `BigBangScreen` | Animate all frames. |
| 17 | Per-frame motion: Title `+= 0.01`, scream `*= 1.01`, models `1.005`; speed depends on the frame rate. | screens | Time or tweens only. |
| 18 | The scream growth uses integer division `(ms/10000)`: factor 1.01 until 20 s, 2.02 after. Unreachable normally, but wrong in intent. | `BigBangScreen` | Explicit formula. |
| 19 | `HydrogenSprite.multiplier` is never incremented, so its reset branch is dead and the rotation is a constant 90.9 degrees; `velocity` (random 1.5 to 3.5) is used only as a draw-order threshold, which makes the front/back swap non-geometric. | `HydrogenSprite` | Draw order from the sign of sin(theta). |
| 20 | Title text top edge sits at H/2 (not centred) and the peak scale is wider than the screen; the scream is drawn squashed into a square. | `TitleScreen`, `BigBangScreen` | Centre, bound, keep aspect. |
| 21 | Mixed clocks: screens use wall-clock `TimeUtils`, hydrogen and particles use frame `delta`. | screens | One scene clock. |
| 22 | The sprite and caption width depend on integer division (`W/10`, `W/40`, `W/80`). | sprites | Fractions of width. |

## Audio, input, assets

| # | Defect | Where | Rewrite rule |
|---|---|---|---|
| 23 | Music is never looped, stopped or ducked; sound pitch 0.9 is hard-coded; no mute. | `BigBangScreen` | Gesture-gated audio with mute (T-0042, planned). |
| 24 | A `CameraInputController` is installed as the input processor on Space and BlackHole and never removed. | `SpaceScreen`, `BlackHoleScreen` | Drop. |
| 25 | `stars.p` stores an absolute Windows path for its image; it only works because the loader uses the file name. | `effects/stars.p` | Manifest paths only. |
| 26 | The GWT build has its own `FontHelper` (new bitmap font per call, no cache, 72 px font) and an empty `AssetManagerFontLoading`, so web captions differ in size from desktop. | `legacy/html/src` | One code path. |
| 27 | Licences: the music track and the Stoney Billy font are UNKNOWN. | `legacy/android/assets` | Not cleared for a public build. |

## Build

| # | Defect | Where |
|---|---|---|
| 28 | The wrapper points at `http://services.gradle.org/distributions/gradle-2.2-all.zip`; `build.gradle` needs Android Gradle plugin 1.0.0, RoboVM 1.0.0-beta-01 and the retired `jcenter()`. `legacy/BUILDING.md` records that the download fails and Gradle 2.2 cannot run on JDK 21. That failure was not re-run here. | `legacy/gradle/wrapper`, `legacy/build.gradle` |

## README gaps and typos

| Item | Detail |
|---|---|
| Chapter 10 missing | Headings jump from Chapter 9 to Chapter 11. |
| Ingrid announced, unused | The intro names Ingrid the Infrared; no chapter uses her. |
| Inconsistent naming | Intro says "Garry the Gamma Particle", chapter 3 says "Gamma Ray". |
| `Time:` lines | Only chapters 2, 4 and 12 give a time. |
| Mini-game mismatch | Chapter 2 says Harry starts at the north and Helen at the west; the prototype starts at bottom-left and top-centre. |
| Probable slips | "matrinomy", "fas fun", "keep keep up", "sytem", "exanding", "cicle", "Perhaps he journey", "Dark Mater", "As the hold hands", "Goldilock's", "planck" (Planck), "its cozy", "Its a timing/tap game", "the eclipse" (ellipse or horizon?), "*Gam*e:" (broken emphasis). |
| Science to check | "The 5th last extinction were the dinosaurs"; "Humans, aka homo erectus" (humans are Homo sapiens); dark matter 25 percent and dark energy 70 percent are rounded. Run `science-fact-checker` and tag each fact. |
