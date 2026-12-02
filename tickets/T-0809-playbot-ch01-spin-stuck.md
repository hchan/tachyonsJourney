---
id: T-0809
title: Play bot gets stuck on "unknown" screen in the ch01 spin mini-game
kind: bug
status: ready
chapter: ch01
parent: none
priority: high
size: S
model: sonnet
depends: [T-0770]
files: [tools/qa/helpers.ts, tools/qa/suites/playthrough.ts, tools/qa/helpers.test.ts, tools/qa/suites/playthrough.test.ts]
---
## Goal
T-0770's live `qa play` run on the PC (report ~/.scratch/qa-runs/t0770-3-play/report.json, session log beside it) ended: `stuck on unknown in ch01-she-said-yes for 120s: Menu Mission: Spin with the Girl Tachyon. Round 1 of 3...`. So the bot's `screen()` in tools/qa/helpers.ts returned 'unknown' while SpinPairGame (src/game/minigames/spinpair/SpinPairGame.ts, root `[data-spin-ui]`) was up. Find why (for example an earlier check in screen() matching first, the attempt/tip panel from T-0517 covering it, or `vis()` failing on the root) and fix detection and/or the mg-spin driver in playthrough.ts so the bot plays through ch01.
## Acceptance
- [ ] Reproduce locally first with the laptop browser (`--local`, headless, our own Chrome only) up to ch01's spin game; record what screen() sees.
- [ ] A unit test for the detection (or driver) that fails first.
- [ ] A local `qa play --local` run passes ch01 (it may stop later for other reasons; report where). `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit src/ game code; if the game must change, stop and report. No remote runs. Kill only your own Chrome PIDs.
