---
id: T-1685
title: Trailer shot data and timeline maths
kind: content
status: ready
chapter: none
parent: T-0058
size: S
model: sonnet
priority: low
depends: []
files: [src/story/trailer.ts, src/story/trailer.test.ts, src/core/trailerTimeline.ts, src/core/trailerTimeline.test.ts]
---
## Goal
Data for a short, silent trailer, played from a "Watch the trailer" button on the Title (T-1687). The scene is T-1686.

- `src/story/trailer.ts`: pure, no imports, like the chapter files. It holds six shots `{ id, backdrop, caption, tag?, holdMs }`. `backdrop` is a plain string. The ids exist in `BACKDROP_IDS` (src/three/stages/backdrops.ts); src/story and src/core must not import src/three, even in tests, so T-1686 checks them. Order: the planet (Title backdrop), `bigbang-glow`, `nebula`, `galaxies`, `star-system`, `lensing`.
- Captions. These are drafts written by the main session under the owner's delegation; run science-fact-checker and dialogue-tone-editor before reporting:
  1. "Tachyon's Journey" (no fact, no tag)
  2. "The Big Bang. About 13.8 billion years ago, our universe began hot and tiny." `established`
  3. "Inflation. In far less than a second, space may have stretched enormously." `best-idea`
  4. "The first stars lit up within a few hundred million years." `best-idea`
  5. "Light from faraway galaxies travels for billions of years to reach us." `established`
  6. "Near a black hole, not even light can climb back out. Can Tachyon find a way past?" `established` (the question is story framing)
- `src/core/trailerTimeline.ts`: pure, imports only types from src/story. Exports `MIN_FLASH_GAP_MS` (at least 334, so at most 3 brightness changes per second), `totalMs(reduced)`, `shotAt(ms, reduced)` (returns an index and the ms into the shot, clamped, with NaN or negative giving 0) and `fadeAlpha(ms, reduced)` (0..1 black overlay at the start and end of each shot). Reduced motion gives the same shots, holds at least as long, and fades of at most 300 ms. Normal fades are 600-900 ms. Everything is driven by time; there are no per-frame increments.

## Acceptance
- [ ] Fails-first: the tests exist and fail before the modules do.
- [ ] Tests: six shots with unique ids and non-empty backdrops; every shot with a fact has a tag in `established | best-idea | what-if`; `shotAt` is monotonic over 0..totalMs; consecutive fades are never closer than `MIN_FLASH_GAP_MS`; reduced has fades ≤ 300 ms and holds ≥ normal; NaN or negative maps to shot 0.
- [ ] depcruise boundaries hold (src/core and src/story import no phaser, three or DOM). `corepack pnpm test`, typecheck and lint pass. Headless only; no build.
