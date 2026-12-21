Covers how each libGDX concept in the prototype maps to the new Phaser 4 + three.js design. Source of truth: `legacy/core/src/` for the old side, `CLAUDE.md` and `tickets/` for the new side. Status (2026-12-20): the new engine exists in `src/`. Rows marked `(planned)` in the "New design" column are not built yet; the others are in the code.

Related: [LEGACY-SPEC.md](LEGACY-SPEC.md), [KNOWN-ISSUES.md](KNOWN-ISSUES.md).

## Concept map

| libGDX prototype | New design | Notes |
|---|---|---|
| `TachyonsJourneyGame extends Game`, `doNewScreen(next, old)` | `Director` plus the chapter registry (`src/story/chapters/index.ts`) | Director is the only code that starts or stops chapter scenes. The chain Title, BigBang, ... becomes registry data, not `new XScreen()` calls. |
| `Screen` (`show`, `render`, `hide`, `dispose`) and `BaseScreen` | Phaser scenes (`create`, `update`, `shutdown`) in `src/game/scenes/` and `src/game/minigames/` (done) | Every scene removes listeners, timers, tweens and DOM nodes on `shutdown`. The old double dispose (`hide` plus `disposeScreen`) goes away. |
| Static `AssetManager`, `AssetManagerHelper.loadAssets()` | Phaser loader in a Preload scene plus a typed asset manifest (`src/game/assets.ts`) | One manifest listing every file; no 404s; no `finishLoading()` every frame. Textures that the Java code loaded with `new Texture` move into the manifest. |
| `FontHelper`, FreeType, `FontParam` cache | Web fonts plus DOM text (planned) | No runtime font generation, no doubling-size loop. Caption scales become CSS sizes. Stoney Billy licence is UNKNOWN: clear it or substitute before a public build. |
| html `FontHelper` and `AssetManagerFontLoading` (GWT copies) | Gone | One code path for all platforms; no per-platform duplicates. |
| `.p` particle files (`explosion`, `hydrogenCollision`, `stars`) | Phaser 4 particle emitter configs (planned) | Redo by eye from the plain-words table in LEGACY-SPEC; do not port field by field. Read the `phaser4-particles` skill first. |
| `particle.png` (32x32 dot) | Generated texture or a licensed file with a `LICENSES.md` row (planned) | Every file under `public/assets/` needs a row. |
| Blender `.g3dj` models (`sphere`, `terry`: two UV-sphere variants; `blackHole`: a cone) | Rebuilt in code as three.js primitives in a `ThreeStage` (planned) | Sphere and cone geometry plus a colour/material; no model loader. Prop and cast stand-ins are already built procedurally (`PROP_LOOKS` in `src/three/assets/propLooks.ts`, `CAST_LOOKS` in `src/three/cast/castLooks.ts`); final models are `(planned)`. Dispose geometry and materials on shutdown. |
| `ModelBatch`, `Environment`, `PerspectiveCamera(75, W, H)` at (0, 0, 7) | three.js `WebGLRenderer` owned by `ThreeHost`, `PerspectiveCamera` (done; the stages use a vertical fov of 40, not libGDX's 75) | One renderer on the back canvas, Phaser transparent canvas in front (spike T-0020, done). |
| `ColorAttribute.AmbientLight`, `DirectionalLight` | three.js `AmbientLight` and `DirectionalLight` (done, in `src/three/stages/ChapterStage.ts` and `PlanetStage.ts`) | Values differ from the prototype: `ChapterStage` uses ambient 0.4 and directional 2, `PlanetStage` ambient 0.25 and directional 2.2 (the prototype used 0.4 and 0.8). Created once, never per frame. |
| `CameraInputController` (mouse orbit) | Dropped | Debug aid in the prototype. |
| `SpriteBatch`, `Sprite`, `TextureRegion.split`, `Animation` | Phaser sprites and spritesheet animations (planned) | Sheets: 400x400 x 4 frames (watching), 600x800 x 4 frames (screaming), 100x100 balls. Fix the frame-index bug by playing the animation by key. |
| `Gdx.graphics.getWidth()/getHeight()` | A fixed 1280 x 720 design space (`src/core/design.ts`) with Phaser scale mode FIT (done, `src/main.ts`) | Express sizes as fractions of width so layout survives resizes. |
| Per-frame increments (`+= 0.01`, `*= 1.01`, `scl(1.005)`, `x += ms/5`) | Tweens and time-based maths | Title 0.6 per second; scream x1.82 per second; glide 200 px/s. Maths lives in pure `src/core` (`timingRing.ts`, `orbit.ts`; T-0012). |
| `TimeUtils.millis()` and `startTime` per screen | Scene clock plus a beat timeline helper in `src/core/timeline.ts` (T-0012) | A beat list `{ at, action }` fires newly elapsed beats; testable without Phaser. |
| `HydrogenSprite` ellipse code | `orbit` function in `src/core` (T-0012) | rx 80, ry 40, period 1 s, seeded random tilt, draw order from the sign of sin(theta). |
| `Sound.play(vol, pitch, pan)`, `Music.play()` | Web Audio synth in `src/game/audio/connectSynth.ts`, which resumes its AudioContext on the first pointer, key or touch gesture and retries on the next gesture if the browser refuses | Sound starts after a gesture and can be muted. |
| Static singletons: `TachyonsJourneyGame.game`, `assetManager`, `disposeScreen`, `GameUtil.doOnceSet`, `FontHelper.cache` | Director-owned flow (done, `src/game/Director.ts`); scene-owned state (planned) beyond what each scene holds today | No `startEventOnce` global flags; a replayed scene behaves like the first play. |
| `GameUtil.log` (per-frame logging, GWT native console) | None, or one debug logger behind a flag (planned) | No logging in hot paths. |
| `DesktopLauncher`, `HtmlLauncher`, Gradle 2.2, GWT | Vite web build, `corepack pnpm` (scaffolded by T-0005) | Web first. Android and iOS launchers are not carried over. |
| `legacy/gimp/*.xcf` art sources, `blender/*.blend` | Stay in `legacy/` as reference | New art is AI-generated 3D later; sprite PNGs reused only with a `LICENSES.md` row. |
| `README.md` chapter list (no chapter 10) | Typed chapter registry (done, `src/story/chapters/index.ts`), with all 12 chapters as data including the approved chapter 10 | Story text lives in data, not scene code. |

## What is not carried over

- Mouse camera control, the `BlankScreen`, the empty `HydrogenPairSprite` and `SpritePlus` stubs, unused fonts (Tangerine, arial-15) and `badlogic.jpg`.
- Android, iOS and desktop launchers; the Windows `.bat` scripts.
- Canvas-drawn captions: readable text is DOM text.

## Mapping rules for builders

- Port behaviour from LEGACY-SPEC, never from the Java line by line.
- Anything shown for more than a moment must respect `prefers-reduced-motion`; the Big Bang fades rather than cuts.
- Keep `src/core` free of `phaser`, `three` and DOM imports.
