# Repo map

Covers every top-level directory and where code lives inside `src/`. Source of truth: the tree; status: current. A test (`tools/ci/docs-links.test.ts`) fails when a top-level directory is missing here.

## Top-level directories

| Directory    | What it holds                                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/`       | The game: `main.ts` plus the layers below                                                                                                      |
| `public/`    | Static files served as is: `public/assets/` (listed in `public/assets/LICENSES.md`) and `public/privacy.html`                                  |
| `docs/`      | Documentation; start at [README.md](README.md)                                                                                                 |
| `tickets/`   | Open tickets and `T-new-*` follow-ups; `tickets/done/` holds `done` and `dropped` ones; schema in [../tickets/README.md](../tickets/README.md) |
| `tests/`     | QA baselines (`tests/qa/baselines/`), kept outside `src/`                                                                                      |
| `tools/`     | Scripts that are not the game: `tools/ci/` (merge, gates, checks), `tools/qa/` (browser QA), `tools/gpu/` (art box client)                     |
| `art/`       | Art provenance records (`art/provenance/`)                                                                                                     |
| `legacy/`    | The libGDX/Java prototype. Reference only, never edited                                                                                        |
| `.claude/`   | Agents, rules and hooks for Claude Code                                                                                                        |
| `.github/`   | Workflows and the pull request template                                                                                                        |
| `.githooks/` | The pre-push hook, installed with `corepack pnpm hooks:install`                                                                                |

`node_modules/`, `dist/` and `.scratch/` are generated or local and not tracked.

## Inside `src/`

| Path                  | Layer                                                                              | Rule                                                                   |
| --------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `src/core/`           | State, rules and maths                                                             | Pure TypeScript, no `phaser`, `three` or DOM                           |
| `src/story/`          | Chapters, endings and types as data                                                | Pure, same rule                                                        |
| `src/game/`           | Phaser scenes, `Director.ts`, shell, audio glue                                    | Only `Director.ts` starts or stops chapter scenes                      |
| `src/game/minigames/` | One folder per mini-game kit                                                       | Report through `MiniGameScene`, never the Director                     |
| `src/three/`          | `ThreeHost`, `ThreeStage` and stages                                               | Only `ThreeHost` creates the renderer                                  |
| `src/three/assets/`   | `ArtSlot`, `artCatalog`, `GltfAssets` (meshopt decoder), generated `modelManifest` | Art falls back to a procedural placeholder; the catalog is empty today |

Details: [ARCHITECTURE.md](ARCHITECTURE.md) and [THREE-BRIDGE.md](THREE-BRIDGE.md). Tests sit next to the code as `*.test.ts`.

## Notable modules

Paths are relative to `src/`.

| Path                              | What it does                                                                             |
| --------------------------------- | ---------------------------------------------------------------------------------------- |
| `core/bonusGames.ts`              | Lists the bonus mini-games in registry order; each unlocks once its chapter is completed |
| `game/ui/BonusGamesPanel.ts`      | DOM panel listing the bonus games; an unlocked game has a Play button                    |
| `story/stringMemories.ts`         | Per-chapter friend and memory line shown on the String game's beads                      |
| `game/minigames/string/beads.ts`  | Builds the String game's memory beads from the chapters and `STRING_MEMORIES`            |
| `core/audio/harmonics.ts`         | Pure harmonic series for string notes, capped at 2000 Hz                                 |
| `core/audio/stringNotes.ts`       | Soft rising string-note cues (base plus quiet harmonics) for chapter 12                  |
| `three/stages/endingBackdrops.ts` | Pure maths for one calm backdrop motion per ending, driven by elapsed seconds            |
| `game/scenes/adapters.ts`         | Wraps the Director's scene runner so any scene start first closes a running Title        |
| `game/scenes/storyBeat.ts`        | Pure helpers: the lines for a story step, and a seeded star field                        |
| `game/scenes/storyStage.ts`       | Requests and mounts the chapter's 3D stage for the story scene                           |
| `game/debugProbe.ts`              | Read-only QA probe, loaded only when `VITE_E2E` is `1`                                   |
| `core/kindWords.ts`               | One shared pattern of shaming words that copy checks import                              |
| `story/winLines.ts`               | Short kind win lines, cycled by win count                                                |
| `story/miniGameLines.ts`          | Player-facing text for the Fusion and Zone Band mini-games                               |
| `game/ui/SaveWarning.ts`          | Calm, dismissible DOM notice shown when a save cannot be written                         |

## Root files

| File                                          | Purpose                                   |
| --------------------------------------------- | ----------------------------------------- |
| `package.json`                                | Scripts, the source of truth for commands |
| `CLAUDE.md`                                   | Rules for agents                          |
| `README.md`                                   | Story spec                                |
| `CHANGELOG.md`                                | One line per merge                        |
| `vite.config.ts`                              | Vite and Vitest config                    |
| `eslint.config.js`, `.dependency-cruiser.cjs` | Layer boundary enforcement                |
