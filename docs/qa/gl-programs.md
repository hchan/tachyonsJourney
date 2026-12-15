# GL programs after title -> story -> title (T-0246)

Status: run once on 2026-11-30 on branch `t-0246` (built with `VITE_E2E=1`). Re-run: `node tools/qa/probes/glCount.ts` (builds its own `VITE_E2E=1` bundle in `~/.scratch/t0246/dist`, serves it, drives its own headless Chrome; raw rows go to `~/.scratch/t0246/glcount.json`, not in the repo).

## Question

QA saw 3 GL programs instead of 2 after one story round trip. Is that a leak, or a shader compiled on first use?

## Method

- `Page.addScriptToEvaluateOnNewDocument` wraps `WebGLRenderingContext` and `WebGL2RenderingContext` `create*` and `delete*` calls (Program, Shader, Buffer, Texture, Framebuffer, Renderbuffer, VertexArray). Each context is tagged with the id of its canvas's parent: `game` (Phaser) or `three-layer` (three.js, `ThreeHost`). "Live" = created minus deleted; "made" = created, cumulative.
- `__tjProbe.memory()` (three's `renderer.info.memory`) and `__tjProbe.contexts()` (back canvases) are recorded at each checkpoint. The probe does not expose `renderer.info.programs`, so the hook stands in for it.
- Flow: title, then three cycles of Continue (story) -> Menu/Escape -> Exit to title -> Yes. The save is seeded at chapter 2 step 0 (a story beat) because the Big Bang route does not complete in this build (see Side finding). 2.5 s settle before each checkpoint.

## Results (programs; other live counts were flat)

| Checkpoint | Phaser live / made | three live / made | three memory (geometries, textures) | Contexts |
| --- | --- | --- | --- | --- |
| title (boot) | 1 / 1 | 1 / 1 | 1, 2 | 2 |
| cycle 1 story | 1 / 1 | 0 / 1 | 0, 1 | 2 |
| cycle 1 title | 1 / 1 | 1 / 2 | 1, 2 | 2 |
| cycle 2 story | 1 / 1 | 0 / 2 | 0, 1 | 2 |
| cycle 2 title | 1 / 1 | 1 / 3 | 1, 2 | 2 |
| cycle 3 story | 1 / 1 | 0 / 3 | 0, 1 | 2 |
| cycle 3 title | 1 / 1 | 1 / 4 | 1, 2 | 2 |

Other live objects at every title checkpoint, all cycles: Phaser 10 textures, 9 buffers, 2 shaders; three 6 textures, 3 framebuffers, 4 buffers, 1 VAO. Nothing grew. One `three-layer` context and one `game` context for the whole run (no context churn).

## Verdict

No leak.

- Live counts are flat on both contexts: Phaser stays at 1 program from the first frame (StoryScene's `add.circle` compiles nothing new; Phaser 4 draws it with the program already built for the title). three goes 1 -> 0 -> 1 -> 0 -> 1 as `PlanetStage` is disposed on leaving the title and rebuilt on return.
- The "3 programs" QA saw is a cumulative creation count: Phaser 1 + three 2 (the original and the rebuilt `PlanetStage` program) after one round trip. Each further round trip adds one cumulative three program, and the previous one has already been deleted.
- Cost: `PlanetStage` recompiles its program each time the title returns. That is by design (dispose on exit) and cheap; caching it in `ThreeHost` would trade it for memory held during chapters and is not recommended.

## Side finding

With a new game, finishing the Big Bang set piece throws `TypeError: Cannot read properties of undefined (reading 'off')` from `BigBangScene.teardown` (the `Skip` button or the natural end, headless Chrome), after which no scene is active and the story never starts. Fixed by `tickets/done/T-0275-bigbang-teardown-throws.md`.
