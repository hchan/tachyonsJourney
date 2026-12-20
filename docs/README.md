# Documentation index

This index lists every doc in the repo with its status and source of truth; it is current. Paths are relative to `docs/` unless they start with `../`.

## Current docs

| Doc                                            | Purpose                                   | Status  | Source of truth |
| ---------------------------------------------- | ----------------------------------------- | ------- | --------------- |
| [../CLAUDE.md](../CLAUDE.md)                   | Rules and architecture summary for agents | current | The repo        |
| [../README.md](../README.md)                   | Story spec for the 12 chapters            | current | Owner           |
| [../tickets/README.md](../tickets/README.md)   | Ticket schema and workflow                | current | `tickets/`      |
| [../legacy/BUILDING.md](../legacy/BUILDING.md) | How the libGDX prototype was built        | current | `legacy/`       |
| [../CHANGELOG.md](../CHANGELOG.md)             | One line per merge                        | current | `git log`       |

## Product and story

| Doc                                              | Purpose                                                        | Status                               | Source of truth                               |
| ------------------------------------------------ | -------------------------------------------------------------- | ------------------------------------ | --------------------------------------------- |
| [GAME-DESIGN.md](GAME-DESIGN.md)                 | Mission, mini-game and progression design                      | current                              | `src/story`                                   |
| [story/VOICE.md](story/VOICE.md)                 | Narrator voice and tone rules                                  | current                              | Owner                                         |
| [story/CHAPTERS.md](story/CHAPTERS.md)           | Chapter list with stable ids                                   | current                              | `src/story/chapters/index.ts`                 |
| [story/ENDINGS.md](story/ENDINGS.md)             | How the game and each chapter end                              | current                              | `src/story`                                   |
| [ENDINGS.md](ENDINGS.md)                         | Choose your ending: questions, endings, save v2, rewind        | current                              | `src/story/endingChoices.ts`                  |
| [story/CAST.md](story/CAST.md)                   | Characters and their roles                                     | current                              | `../README.md`                                |
| [SCIENCE-NOTES.md](SCIENCE-NOTES.md)             | Science claims with tier and row id                            | current                              | `src/story`                                   |
| [AUDIENCE.md](AUDIENCE.md)                       | Ages 9-13 reading level and safety                             | current                              | Owner                                         |
| [ACCESSIBILITY.md](ACCESSIBILITY.md)             | Reduced motion, DOM text, flash limits                         | current                              | `src/game`                                    |
| [GLOSSARY.md](GLOSSARY.md)                       | Project and science terms                                      | current                              | This repo                                     |
| [story/MINIGAME-PLAN.md](story/MINIGAME-PLAN.md) | Which scene plays each chapter's mini-game and the build order | current                              | `src/story/chapters/`                         |
| [NO-GAME-OVER.md](NO-GAME-OVER.md)               | The no-game-over rules and the tests that guard them           | current                              | `src/game/noGameOver.test.ts`                 |
| [UI-SCALE.md](UI-SCALE.md)                       | UI scale and the overlay root                                  | current                              | `src/core/uiScale.ts`                         |
| [PRIVACY.md](PRIVACY.md)                         | What the game stores and what it never sends                   | current                              | `public/privacy.html`                         |
| [KEYBOARD.md](KEYBOARD.md)                       | Every key on every screen and the held-key rule                | current                              | `src/game/minigames/heldKey.contract.test.ts` |
| [LEARN.md](LEARN.md)                             | The Explore hub: calendar, discoveries and Word book           | current                              | `src/game/ui/ExplorePanel.ts`                 |
| [FACT-BOOK.md](FACT-BOOK.md)                     | The Fact book and the tag quiz                                 | current                              | `src/core/factBook.ts`                        |
| [CHAPTER-FLOW.md](CHAPTER-FLOW.md)               | One chapter end to end: card, beats, facts, mini-game, saves   | current                              | `src/game/Director.ts`                        |

## Engineering

| Doc                                          | Purpose                                                                      | Status                            | Source of truth                         |
| -------------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------- | --------------------------------------- |
| [ARCHITECTURE.md](ARCHITECTURE.md)           | Layers, Director, registry, boundaries                                       | current                           | `src/`                                  |
| [THREE-BRIDGE.md](THREE-BRIDGE.md)           | ThreeHost, ThreeStage and the two canvases                                   | current                           | `src/three`                             |
| [UI-HELPERS.md](UI-HELPERS.md)               | Shared UI helpers: focus trap, fatal message, speakers, stage frame, credits | current                           | `src/game/ui`                           |
| [PLAYER-SHELL.md](PLAYER-SHELL.md)           | Settings, Menu button, pause, save controls                                  | current                           | `src/game/shell.ts`                     |
| [REDUCED-MOTION.md](REDUCED-MOTION.md)       | How each scene reacts to the setting changing live                           | current                           | `src/game`                              |
| [MINIGAMES.md](MINIGAMES.md)                 | The MiniGameScene contract and each mini-game                                | current                           | `src/game/minigames`                    |
| [SAVE-FORMAT.md](SAVE-FORMAT.md)             | Save schema and migration                                                    | current                           | `src/core/save.ts`                      |
| [ASSETS.md](ASSETS.md)                       | Asset pipeline and naming                                                    | planned                           | `public/assets/`                        |
| [ASSET-LICENSES.md](ASSET-LICENSES.md)       | Licence status of every asset                                                | current                           | `public/assets/LICENSES.md`             |
| [PERFORMANCE.md](PERFORMANCE.md)             | What the QA perf suite measures; budgets are planned                         | current                           | `tools/qa/suites/perf.ts`               |
| [AUDIO.md](AUDIO.md)                         | Synthesised sound: recipes, SynthHost, mix                                   | current                           | `src/core/audio`, `src/game/audio`      |
| [BUNDLE-SIZE.md](BUNDLE-SIZE.md)             | Chunk size budget and the size check                                         | current                           | `tools/ci/size-check.ts`                |
| [ci/REMOTE-GATE.md](ci/REMOTE-GATE.md)       | Run the gate on the GPU PC; git-dependent tests planned                      | partly exists (git tests planned) | `tools/ci/gate-remote.ts`, `tools/gpu/` |
| [ci/PUSHING.md](ci/PUSHING.md)               | The owner-run push:main script (green-checked fast-forward push)             | exists                            | `tools/ci/push-master.ts`               |
| [TESTING.md](TESTING.md)                     | Test commands, layout and the docs honesty test                              | current                           | `package.json`                          |
| [REPO-MAP.md](REPO-MAP.md)                   | Where each top-level directory lives                                         | current                           | The tree                                |
| [PLAYTEST.md](PLAYTEST.md)                   | QA suites, browser safety rules, device pass and kid playtest script         | current                           | `tools/qa/run.ts`                       |
| [qa/resolutions.md](qa/resolutions.md)       | Resolution QA matrix (T-0210)                                                | current                           | `tools/qa`                              |
| [qa/PLAY-BOT.md](qa/PLAY-BOT.md)             | QA play bot: one row per mini-game screen, the 120 s stuck rule              | current                           | `tools/qa/suites/playthrough.ts`        |
| [qa/gl-programs.md](qa/gl-programs.md)       | GL program count after title, story, title (T-0246)                          | current                           | `tools/qa/probes`                       |
| [qa/gpu-lane-proof.md](qa/gpu-lane-proof.md) | GPU lane proof run 1: remote smoke failed, probe unanswered (T-0610)         | current                           | `tools/qa`                              |
| [qa/REMOTE-PROBE.md](qa/REMOTE-PROBE.md)     | Remote QA probe failure: symptom, evidence, cause, using --debug             | current                           | `tools/qa`                              |
| [DEPLOYMENT.md](DEPLOYMENT.md)               | How the web build is published                                               | planned                           | CI config                               |

## Process

| Doc                                            | Purpose                                                     | Status            | Source of truth        |
| ---------------------------------------------- | ----------------------------------------------------------- | ----------------- | ---------------------- |
| [BRANCHING.md](BRANCHING.md)                   | Branch and merge rules                                      | current           | `../CLAUDE.md`         |
| [OPTIMISTIC-CI.md](OPTIMISTIC-CI.md)           | Merge first, check after                                    | current           | `package.json` scripts |
| [TICKETS.md](TICKETS.md)                       | Ticket lifecycle in detail                                  | current           | `../tickets/README.md` |
| [DISPATCH.md](DISPATCH.md)                     | How agents are given tickets                                | current           | `../tickets/README.md` |
| [DEFINITION-OF-DONE.md](DEFINITION-OF-DONE.md) | When a ticket counts as done                                | current           | `../tickets/README.md` |
| [CLAUDE-SETUP.md](CLAUDE-SETUP.md)             | Agents, rules and hooks in `.claude/`                       | planned           | `.claude/`             |
| [RELEASE.md](RELEASE.md)                       | How a release is cut                                        | planned           | `../CHANGELOG.md`      |
| [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)   | What stands between `master` and the first public web build | current, planning | Tickets                |

## Art

| Doc                                            | Purpose                                                                 | Status                                    | Source of truth                  |
| ---------------------------------------------- | ----------------------------------------------------------------------- | ----------------------------------------- | -------------------------------- |
| [art/STYLE-BIBLE.md](art/STYLE-BIBLE.md)       | Visual style rules for concept, cleanup and renders                     | planned (proposal)                        | Owner                            |
| [art/ASSET-LIST.md](art/ASSET-LIST.md)         | One row per art asset per chapter                                       | planned                                   | `src/story/chapters/`            |
| [art/GPU-TRANSPORT.md](art/GPU-TRANSPORT.md)   | Direct ssh transport for the GPU PC: config, CLI, exit codes, redaction | exists (T-0160 to T-0163)                 | `tools/gpu/`                     |
| [art/ASSET-PIPELINE.md](art/ASSET-PIPELINE.md) | Mac side of the art pipeline: budgets, import, model manifest, ArtSlot  | exists (T-0165 to T-0169, T-0172)         | `tools/ci/`, `src/three/assets/` |
| [art/GPU-ART.md](art/GPU-ART.md)               | AI 3D art pipeline (no host, IP or keys)                                | partly exists (PC stages planned, T-0043) | Owner                            |
| [art/ART-DIRECTION.md](art/ART-DIRECTION.md)   | Per-chapter art direction                                               | planned                                   | Owner                            |

## Legacy

| Doc                                              | Purpose                               | Status  | Source of truth |
| ------------------------------------------------ | ------------------------------------- | ------- | --------------- |
| [legacy/LEGACY-SPEC.md](legacy/LEGACY-SPEC.md)   | What the libGDX prototype does        | current | `../legacy/`    |
| [legacy/MIGRATION.md](legacy/MIGRATION.md)       | What moves from legacy to the rewrite | current | `../legacy/`    |
| [legacy/KNOWN-ISSUES.md](legacy/KNOWN-ISSUES.md) | Known legacy bugs                     | current | `../legacy/`    |

## Decisions (ADRs)

Index: [adr/README.md](adr/README.md). Template: [adr/TEMPLATE.md](adr/TEMPLATE.md). The eight first ADRs are listed there.

## Planned markers

A whole doc about something not built starts with `> Status: planned. Nothing here exists yet (DATE, T-NNNN).`. A single line about something not built ends with `(planned)`.

## Style guide

1. The first line under the title says what the doc covers, its source of truth and whether it is current or planned.
2. Describe only what is merged. Mark the rest `(planned)` with a ticket id.
3. Use tables for more than 3 parallel items. Use prose only for reasons.
4. Target 40-150 lines. Split a doc past 200 lines. Keep table rows under 200 characters.
5. No filler. Link instead of recapping. One fact lives in one place.
6. Use plain words, active voice and present tense. Write for an agent that has read nothing else.
7. Date a decision (`owner, 2026-11-30`) only when it overrides a default or will be questioned.
8. Put commands and paths in backticks exactly as they run. Never write a host, IP address, user name or key.
9. Science claims carry their tier (established, best current idea, what-if) and a SCIENCE-NOTES row id.
10. When code and a doc disagree, the code wins and the doc is fixed in the same commit.
