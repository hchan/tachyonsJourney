# ADR 0002: Two canvases for 2D and 3D

Status: Accepted (2026-12-20, headless browser checks in T-0020).

## Context

Several chapters want real 3D (planets, particles, space scenes) while UI, dialogue,
input and 2D mini-games are best served by Phaser (ADR 0001). Planning on 2026-11-30
looked at how to combine them. Two facts drive the choice: Phaser 4 creates a WebGL1
context in our setup while current three.js needs WebGL2, and the two renderers each
cache GL state, so they cannot safely share one context. Evidence: README.md for the
chapter list, planning on 2026-11-30.

## Decision

- three.js draws on its own canvas placed behind a transparent Phaser canvas.
- One lazy `ThreeHost` per game owns the single `WebGLRenderer` and the back canvas.
  It is created on first use, so chapters without 3D pay nothing.
- One `ThreeStage` per scene holds that scene's 3D content and disposes it on shutdown.
- Phaser owns the single animation loop and all input. The host renders when Phaser
  ticks; three never runs its own `requestAnimationFrame`.
- Pass/fail spike T-0020 proved the stack in headless desktop browsers (there is no phone target). Plan B if it
  fails: bake the 3D to sprites or video and use Phaser alone.

## Rejected alternatives

- Share one WebGL context: Phaser 4 creates WebGL1 while current three needs WebGL2,
  and both renderers cache GL state separately, so they corrupt each other.
- Render three to a texture inside Phaser: a full-screen upload every frame is slow
  on phones.
- Three-only chapters with a scene router: UI and dialogue would be built twice.

## Consequences

- Two canvases to size, stack and keep in sync on resize; pointer events must reach
  Phaser (the top canvas), never the back canvas.
- Disposal discipline is mandatory: only `ThreeHost` creates or disposes the
  renderer, and leaving a chapter must restore `renderer.info.memory` (tests assert it).
- The spike T-0020 passed headless on 2026-12-20, so dependent work is no longer gated.
- If plan B is taken, `ThreeHost` and `ThreeStage` are dropped and this ADR is
  superseded.
