# Three bridge

How three.js draws behind Phaser: the two canvases, the loop, input, pixel ratio, disposal and context loss. Source of truth: `src/three` and `index.html`. Status: current (2026-12-16, T-0037), context-loss handling added by T-0066, throwing-stage drop by T-1454. Decision: [ADR 0002](adr/0002-two-canvases.md) (Proposed until spike T-0020 is accepted).

## Two canvases

| Layer | Element                                                                 | Owner         | Notes                                                   |
| ----- | ----------------------------------------------------------------------- | ------------- | ------------------------------------------------------- |
| Back  | `<canvas>` inside `#three-layer` (`z-index: 0`, `pointer-events: none`) | `ThreeHost`   | WebGL2, `alpha: true`, hidden while no stage is mounted |
| Front | Phaser canvas inside `#game` (`z-index: 1`)                             | `Phaser.Game` | `transparent: true`, so the back layer shows through    |
| Text  | DOM nodes from `src/game/ui/`                                           | Each scene    | Readable text is never canvas text                      |

The two renderers never share a WebGL context: Phaser 4 and three cache GL state separately (ADR 0002).

## Pieces

| Piece                | File                                  | Job                                                                                                                                                                                            |
| -------------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `getThreeHost(game)` | `src/three/ThreeHost.ts`              | Returns the game's one host; the first call loads `three` with a dynamic `import('three')`, so three is its own chunk                                                                          |
| `ThreeHost`          | `src/three/ThreeHost.ts`              | Owns the one `WebGLRenderer` and back canvas; mounts one stage at a time; renders it                                                                                                           |
| `domView(game)`      | `src/three/ThreeHost.ts`              | Attaches the back canvas to `#three-layer` and measures the Phaser canvas                                                                                                                      |
| `ThreeStage`         | `src/three/ThreeStage.ts`             | One scene's 3D: `scene`, `camera`, `update()`, `resize()`, `own()`, `dispose()`                                                                                                                |
| `PlanetStage`        | `src/three/stages/PlanetStage.ts`     | A seeded procedural planet; no asset files                                                                                                                                                     |
| `StringStage`        | `src/three/stages/StringStage.ts`     | The chapter 12 string in 3D, in front of the `wormhole` backdrop, driven by `setState()` snapshots from the string game                                                                        |
| `ArtSlot`            | `src/three/assets/ArtSlot.ts`         | One place in a stage where art goes: a procedural placeholder at once, then the catalogued model fades in over it                                                                              |
| `ART_CATALOG`        | `src/three/assets/artCatalog.ts`      | Maps an art id to a model id in `MODELS` (`modelManifest.ts`); empty today, so every slot keeps its placeholder                                                                                |
| `loadGltf`           | `src/three/assets/GltfAssets.ts`      | Loads a `.glb` into a stage; `defaultSource()` sets the meshopt decoder so compressed models load                                                                                              |
| `createCastMaterial` | `src/three/cast/castMaterial.ts`      | One `ShaderMaterial` per cast member: body glow, cool rim light and the face drawn by maths in the fragment shader (no texture); the caller disposes it                                        |
| `buildPropLook`      | `src/three/assets/propLooks.ts`       | The procedural placeholder for a prop id; `PROP_LOOKS` maps an id to a shape and colour, `propLookFor` falls back to `DEFAULT_PROP_LOOK`; fresh geometry each call, which the `ArtSlot` adopts |
| `MemoryRenderer`     | `src/three/testing/memoryRenderer.ts` | Shared fake renderer for Node memory tests, with `TestView` (see Tests)                                                                                                                        |

`ThreeHost` imports no Phaser: it uses small structural types (`GameLike`, `EmitterLike`, `RendererLike`, `HostView`) that `Phaser.Game` satisfies and Node emitters fake in `ThreeHost.test.ts`.

## Art slots

`ArtSlot` takes a stage, an art id and a `placeholder` builder. The constructor builds the placeholder into `slot.root` and hands its resources to the stage. `load()` looks the id up in `ART_CATALOG`, resolves the model URL with `modelUrl()` and calls `loadGltf`. On success the placeholder is hidden and the model fades in over 400 ms (`ART_FADE_MS`), driven by the time passed to `update(timeMs)`; with reduced motion it appears at once. A missing catalog entry, a failed load or the 8 s timeout (`ART_LOAD_TIMEOUT_MS`) keeps the placeholder and logs one `console.warn`. `load()` never rejects. The slot registers itself with the stage, so disposing the stage clears the timer and ignores late results. The catalog is empty: the game ships with no AI models yet. `ChapterStage` (`src/three/stages/ChapterStage.ts`) builds a chapter's backdrop, props and cast from its `art` manifest, each as an `ArtSlot`. `StoryScene` mounts it behind a story step through `mountStoryStage` (`src/game/scenes/storyStage.ts`), and `TrailerScene` (`src/game/scenes/setpieces/TrailerScene.ts`) mounts one for each shot's backdrop.

A story beat may carry its own `art` (`StoryBeat.art` in `src/story/types.ts`) so a scene shows only who and what is really there. `backdrop`, `props` and `cast` are each optional and replace the chapter's value (`[]` means none). `StoryScene` merges it over `chapter.art` with `beatArt`; a beat without it looks like the chapter. The chapter's own `art` is not changed: the friends list (`src/core/friends.ts`) reads it, and so does the string mini-game, whose memory beads (`src/game/minigames/string/beads.ts`) take their friends from that list.

A beat's `art` may also name moods, such as `moods: { tachyon: 'sad' }`. Each id must be in that beat's cast. `ChapterStage` calls `CastOrb.setMood`, which sets the `uSad` uniform on the orb's own material: no second material or shader, and nothing extra to dispose. `sad` is a small downturned mouth and a slightly lowered lid. A mood lasts for its beat only. In every mood, a closed or nearly closed eye is drawn as a soft downward curve.

`joined: [id, id]` names two neighbours in `cast` to draw pressed together. The pair follows the order of `cast` (the first id stands just before the second): they overlap a little, lean in, bob as one and have one still, warm glow behind them. The speaker `<id>-and-<id>` (`harry-and-helen`) lights both, whether they are joined or not, and `girl-tachyon` lights `tera`.

`leaves: { <cast id>: <line id> }` takes a cast member off the stage when that line of the beat starts (`'garry-green': 'ch06.donum.3'`). `StoryScene` calls `ChapterStage.leave(id)`: the friend fades out over 1 s, then those who stay glide for 1 s to where a row without them would stand, and grow or shrink to match. Under reduced motion there is only a 0.3 s fade and nobody moves. A stage that loads after the line has started gets `leave(id, true)`, so the friend is not there at all. Someone who has left is not lit and no longer bobs or blinks. A restart builds a new stage with everybody on it, and the chapter's own `art` (which mini-games and the friends list read) does not change. The id must be in the beat's cast and must not be one of a joined pair, and the friend speaks no line from there on; `chapterArt.test.ts` checks this. The fade blends by a constant (`blendAlpha`), so the cast shader needs no opacity and no material is added.

## Backdrops

`buildBackdrop` in `src/three/stages/backdrops.ts` makes a procedural sky per id (`BACKDROP_IDS`). `cosmic-web` (dark matter) is faint threads (`LineSegments`) joining about 36 knots (`Points` with a 64 px glow texture), in blue and violet, no saturated red. Its group drifts slowly from elapsed time and fades with `fadeLevel`; with reduced motion it holds still at full brightness, from the first frame if the setting is already on when the backdrop is first updated. If the setting is turned on mid-run, rotation and fade ease to rest instead of cutting, and turning it off eases back; see [REDUCED-MOTION.md](REDUCED-MOTION.md#backdrop-easing). The stage's resource collection frees its geometries, materials and textures like any other backdrop.

`star-core` is the inside of a star, so it has no star field. A solid 16:9 plane of gas, bigger than the view, is painted once by `starCorePixels` (384x216): round cells that swirl round a blue-white heart over the characters' heads, warm white to gold near it, deep amber and violet-brown at the edges, and calmer and deeper where the characters stand. Only a small glow on the heart fades; with reduced motion it holds still.

`woodland` is the ground under Molly's home, on the last beat of chapter 8 (`ch08.home`) only. A solid evening sky is painted once by `duskSkyPixels` (384x216), with a few stars of its own high up, so it has no star field. In front of it are four ridges of soft hills, then ferns, bushes and tiny fern sprigs: flat shapes with a colour at each corner, so they stay sharp at any size. Below a thin lit crest every hill is dark enough to stand 3 to 1 behind Molly's brown body (the Style Bible rule; a test checks the colours). The far ridge is high enough that the feet of the cast and props stay on the ground when `ChapterStage.frame` lifts them for a tall text panel, and the oak stands on a hill in the usual picture. The ground reaches past the sides and the bottom of the view and darkens towards the sides. Nothing in it moves.

### Backdrop ids

| Id               | Look                                                             | Chapter |
| ---------------- | ---------------------------------------------------------------- | ------- |
| `bigbang-glow`   | A warm glow billboard                                            | 1       |
| `nebula`         | A soft gas cloud                                                 | 2       |
| `planet`         | A planet sky                                                     | 6, 8    |
| `galaxies`       | Scattered galaxies                                               | 4, 7    |
| `star-core`      | The inside of a star (below)                                     | 2, 3    |
| `star-system`    | A solid Sun with a breathing halo, and orbit rings round it      | 5       |
| `sun-aside`      | The Sun off to the upper right, with orbit rings round it        | 7       |
| `cosmic-web`     | Faint threads and knots (above)                                  | 11      |
| `lensing`        | A soft cluster with thin arcs of bent light (gravitational lens) | 9       |
| `redshift-field` | Galaxies from near (blue-white, big) to far (warm, small, faint) | 10      |
| `wormhole`       | A slow tunnel of arcs with one thin glowing string line          | 12      |
| `woodland`       | Soft hills, ferns and low plants at dusk (below)                 | 8       |

Any other id gets a generic star field.

### Ending backdrops

`src/three/stages/endingBackdrops.ts` maps each ending id to one backdrop and a calm motion: `endingBackdrop(id)` returns the backdrop id and a `pose(elapsedSeconds, reducedMotion)` giving a `scale` and `brightness`. It is pure maths with no three imports; an unknown id gets the canonical ending's. With reduced motion the pose is the static starting one.

| Ending             | Backdrop      | Motion                             |
| ------------------ | ------------- | ---------------------------------- |
| `big-rip`          | `galaxies`    | Spreads apart (scale up to 1.5)    |
| `big-crunch`       | `galaxies`    | Draws together (scale down to 0.5) |
| `big-freeze`       | `star-system` | Dims to 30 percent                 |
| `no-end`           | `nebula`      | Brightens from 50 percent          |
| `phase-transition` | `cosmic-web`  | Slow fade                          |

`EndingScene` uses it: it mounts an `EndingBackdropStage` (T-0714) that shows the pose for the chosen ending. The stage counts only the time spent with motion on. An ending opened with reduced motion on stays at the starting pose; switching the setting on mid-run holds the backdrop where it is, and switching it off carries on from there.

## Using it from a scene

`TitleScene` is a user, and `EndingScene` follows the same pattern. It checks `webgl2Available()`, awaits `getThreeHost(this.game)`, returns if the scene shut down meanwhile, then calls `host.mountForScene(this.events, new PlanetStage(host.three, { reducedMotion }))`. If WebGL2 is missing or three fails to load, it draws a 2D star field instead; the next `getThreeHost` call retries.

The string mini-game mounts `StringStage` through `mountStringStage` (`src/game/minigames/string/stringStage.ts`), built like `mountStoryStage`: a lazy import of the stage, a WebGL2 check and an `isCurrent` guard, so a load that finishes after the scene shut down mounts nothing. A failure is silent for the player and leaves the 2D game as it was. `StringGame` pushes state with `stage.setState()` and only drops its reference on teardown; the host disposes the stage.

A stage is created with `host.three` (the lazily loaded module), never with a static `import * as THREE from 'three'` value import.

## Loop and timing

- Phaser owns the one loop. The host renders on Phaser's `poststep` game event with `(time, delta)` in ms; three never calls `requestAnimationFrame`.
- `stage.update(timeMs, deltaMs)` must move things as a function of time. `PlanetStage` turns by `planetAngle(elapsedMs, ...)`.
- If `stage.update` or the render call throws, the host catches it once, unmounts and disposes that stage and hides the back canvas. Nothing is shown to the player, and Phaser and the DOM keep running. If the unmount also throws, the host clears its stage and hides the canvas anyway. A stage mounted afterwards renders normally.
- The host pauses on Phaser's `hidden` event (Page Visibility) and resumes and re-syncs on `visible`.
- Reduced motion slows stage motion: `PlanetStage` turns at `REDUCED_MOTION_FACTOR` (0.25) and `setReducedMotion()` changes it without a jump.

## Input

Phaser owns all input. The back canvas and `#three-layer` both have `pointer-events: none`, and the Phaser canvas sits above them, so every pointer event reaches Phaser. 3D picking (raycasting from a Phaser pointer into a stage) does not exist (planned).

## Size and pixel ratio

`ThreeHost.sync()` runs on construction, on Phaser scale `resize` and `orientationchange`, on `visible`, and when the slow-frame rule (below) steps down.

1. `domView.measure()` reads the Phaser canvas rect relative to `#three-layer`.
2. Pixel ratio is `min(1280k / cssWidth, maxPixelRatio) * step`, where `k = computeRenderScale({ displayWidth, dpr })` (`src/core/renderScale.ts`) is the same scale Phaser uses, so the Phaser canvas has a 1280k x 720k buffer (at most about 2560x1440) and the three canvas matches it unless the cap below applies or a slow-frame step is in place. It may be below 1 on big displays (3840x2160@1 gives 2/3, a 2560-wide buffer). `DEFAULT_MAX_PIXEL_RATIO` is 2. `step` is 1, 0.75 or 0.5 under the slow-frame rule (see Slow frames).

   Phone cost: the Phaser-matching buffer can ask for more pixels than the old `min(dpr, 2)` rule (for example 1920x1080@1.25 now gets 2560 wide, was 2400). The cap of 2 still bounds the three canvas on small phones, where its buffer can end up smaller than Phaser's. The QA matrix accepts that smaller buffer (T-1417).

3. The renderer gets `setPixelRatio()` and `setSize(w, h, false)`; the host writes the CSS `left`, `top`, `width`, `height` itself.
4. The mounted stage gets `resize(w, h)`; the base class updates a `PerspectiveCamera` aspect.

A zero-size rect or an unchanged size is skipped.

### Slow frames

`src/three/renderScale.ts` lowers the pixel ratio when frames are slow. The step is `scaleOf()` of the host's state: one of `SCALE_STEPS`, 1, 0.75 or 0.5. It starts at 1 and only ever steps down.

- Each Phaser `poststep` counts as a frame, timed by Phaser's own time, not its smoothed delta. A frame counts for at most 100 ms (`MAX_SAMPLE_MS`). A gap over 500 ms (`STALL_MS`) is not a frame.
- Frames count only while a stage is mounted and the host is not paused, context lost or occluded.
- The first 2000 ms (`WARMUP_MS`) after a mount, a `visible` event, an occlusion ending, a context restore or a step are ignored.
- Frames are averaged in windows of 1500 ms (`WINDOW_MS`). A window averaging over 36 ms (`SLOW_FRAME_MS`) is slow. Two slow windows in a row (`SLOW_WINDOWS`) step down one level. A fast window clears the count.
- The lowest step is 0.5 with antialiasing and 0.75 without it (see Software drawing).
- A step calls `sync()` at once, so the buffer changes before the next frame draws.
- The step lasts until the page reloads. It carries over to the next scene, because the host lives for the whole game.

### Software drawing

`defaultRenderer` decides antialiasing once, when the host creates the renderer. `askGraphics()` asks for one throwaway WebGL2 context: first with `failIfMajorPerformanceCaveat`, and without that flag only if the first is refused. The context is released at once.

`drawsInSoftware()` answers yes when a context is given and either the strict one was refused, or the GL renderer name contains `swiftshader`, `llvmpipe`, `softpipe`, `software` or `basic render` (any case). With no context at all the answer is no.

On a yes, the renderer is created with `antialias: false`, and the slow-frame rule stops at 0.75 instead of 0.5. Without antialiasing the last step shows stair-stepped edges on the text. The floor is read from the real context's antialias setting, so it follows what the browser gave.

## Disposal

| Who                       | Frees                                                                                             | When                                                         |
| ------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `ThreeStage.dispose()`    | Everything passed to `own()` (geometry, material, texture, light), newest first; clears the scene | Called by the host; safe twice; `own()` after dispose throws |
| `ThreeHost.mountForScene` | Unmounts and disposes the stage                                                                   | The Phaser scene's `shutdown` event                          |
| `ThreeHost.mount`         | Disposes the previous stage                                                                       | A new stage is mounted                                       |
| `ThreeHost.destroy()`     | Stage, listeners, back canvas, `forceContextLoss()`, `renderer.dispose()`                         | Phaser's game `destroy` event                                |

Only `ThreeHost` creates or disposes the renderer. Leaving a scene returns `renderer.info.memory` (geometries, textures) to its earlier value; `ThreeHost.test.ts` asserts it for `PlanetStage` and over 50 enter and exit cycles. Rules: `.claude/rules/three-render.md`; run `three-disposal-reviewer` on any `src/three` change.

## Context loss

- On `destroy()` the host calls `forceContextLoss()` to release the GPU context at once.
- The host listens for `webglcontextlost` and `webglcontextrestored` on the back canvas. On loss it calls `preventDefault()` (so the browser may restore the context), stops rendering and hides the canvas. On restore it shows the canvas again (if a stage is mounted) and draws at once; three re-uploads its geometries and textures itself, so the stage is not rebuilt.
- A stage mounted while the context is lost stays hidden until restore. Both listeners are removed in `destroy()`.
- If the browser never restores the context, the back canvas stays hidden. Only `StoryScene` has a 2D fallback: if the context stays lost for 2 s (`CONTEXT_LOSS_FALLBACK_MS`), it fades in a Phaser star field (`watchContextLoss` and `starFallbackFade` in `src/game/scenes/storyStage.ts`; a shorter fade and no twinkle under reduced motion), which stays until that story step ends. Elsewhere nothing replaces the back canvas. The Phaser layer and DOM text do not depend on the back canvas.

## Tests

`src/three/ThreeHost.test.ts` runs in Node with fake emitters and a fake renderer: one host per game, lazy load, render only on `poststep`, pause while hidden, 10 resizes, 50 mount cycles, shutdown hooks, destroy and memory baseline. `src/three/ThreeHost.stepError.test.ts` covers a throwing stage being dropped once (memory back to baseline, no second dispose on shutdown, a new stage rendering afterwards, and the dispose-throws case). `src/three/assets/ArtSlot.test.ts`, `GltfAssets.test.ts` and `modelManifest.test.ts` cover the art slot, the loader and the manifest. Memory baseline tests for leaving scenes: `src/game/scenes/TitleScene.memory.test.ts`, `src/game/scenes/EndingScene.memory.test.ts` and `src/three/PlanetStage.memory.test.ts`; `src/three/stages/ChapterStage.test.ts` covers `ChapterStage` backdrops freeing their memory on dispose. `src/three/stages/StringStage.memory.test.ts` covers `StringStage`, and `src/game/minigames/string/StringGame.three.test.ts` covers its mounting, restarts, late loads and disposal from the game.

### Memory test helper

`src/three/testing/memoryRenderer.ts` exports `MemoryRenderer` and `TestView`. `MemoryRenderer` implements `RendererLike` and fakes three's `info.memory`: the first `render()` of a scene counts each geometry and texture reachable from a mesh, points, line or sprite object up (`geometries`, `textures`), and the resource's `dispose` event counts it down. Textures are found in direct material properties and inside a `ShaderMaterial`'s `uniforms` (single values or arrays). It also has a `materials` getter: the number of materials a render has seen and not yet disposed. It is kept apart from `info.memory` (which mirrors three's two counters, and tests compare it whole) so a leaked material still shows; materials never reached by a render are not counted. It does not model render targets, programs, context loss, resources not reachable from a mesh, points, line or sprite, or real GPU memory. `TestView` is a fixed 1280x720 view at pixel ratio 1. `ThreeHost.test.ts` keeps its own recording renderer because it needs canvas listeners, context loss and recorded sizes.

A memory test follows `src/three/PlanetStage.memory.test.ts`:

1. Build a host with `getThreeHost(game, { view: new TestView(), loadThree: async () => THREE, createRenderer: () => renderer })`, where `renderer` is a `MemoryRenderer`.
2. Copy the baseline: `const baseline = { ...renderer.info.memory }`.
3. Mount a stage with `host.mountForScene(sceneEvents, stage)` and emit `GameEvent.PostStep` so the renderer uploads its resources; assert the counts rose above the baseline and `renderer.materials` is greater than 0.
4. Emit `SCENE_SHUTDOWN` on the scene emitter, then assert `renderer.info.memory` equals the baseline and `renderer.materials` is 0.

Other users: the `TitleScene`, `EndingScene` and `StoryScene` memory tests under `src/game/scenes/`, `src/three/stages/allStages.contract.test.ts` and `src/game/Director.memory.test.ts`, which runs chapters through the real `Director` on the `fakeSceneManager` in `src/game/testing/fakeSceneManager.ts`. `src/three/cast/castMaterial.test.ts` and `src/three/assets/propLooks.test.ts` cover `createCastMaterial` and the prop look table.

Real-browser checks: spike T-0020 and the browser matrix [PERFORMANCE.md](PERFORMANCE.md).
