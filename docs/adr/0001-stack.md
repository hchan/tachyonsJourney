# ADR 0001: Stack

Status: Accepted (owner, 2026-11-30)

## Context

Tachyon's Journey is an educational game for ages 9-13 (story spec: README.md). The
existing prototype is libGDX/Java with a GWT web target, now in `legacy/`. Planning on
2026-11-30 found that its Gradle 2.2 build cannot run on JDK 21, so the web target can
no longer be built without restoring an old toolchain. The game also needs to reach
children on school and home browsers with no install, so web comes first.

## Decision

- Engine: Phaser 4.2.1.
- Language: TypeScript in strict mode.
- Build and dev server: Vite.
- Tests: Vitest.
- Package manager: pnpm, run through `corepack pnpm`.
- Target: web first. Other targets (wrapped app, desktop) are a later question.

3D content is added with three.js on a second canvas; that is a separate decision
(ADR 0002).

## Rejected alternatives

- Keep libGDX/GWT: Gradle 2.2 cannot run on JDK 21, GWT is a dead end for new web
  work, and every fix would be spent on a toolchain we are leaving.
- Godot web export: heavy download for a browser game, a separate scripting language
  and editor workflow, and weaker fit with a data-driven TypeScript story layer.
- three.js only: strong for 3D, but UI, dialogue, input and 2D mini-games would all
  have to be built from scratch.
- PixiJS: a good renderer, but it is not a game framework; scenes, input, tweens,
  audio and the loader would have to be assembled by hand.

## Consequences

- One language for engine, story data and tests, with strict types guarding the data.
- The Java prototype is reference only; nothing is ported in place (ADR 0007).
- We depend on Phaser 4, which is newer than most community examples; version is
  pinned and upgrades are deliberate.
- Mobile browser performance must be watched from the start (see ADR 0002).
- Evidence: README.md, legacy build notes (`legacy/BUILDING.md`), planning on 2026-11-30.
