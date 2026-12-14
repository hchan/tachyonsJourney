---
id: T-1015
title: Play bot: pull the string with Space/tap in mg-string so the run reaches the ending
kind: test
chapter: none
parent: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/playthrough.ts]
---
## Goal
`node tools/qa/run.ts play --local --max-ms 900000` now gets through ch01-ch11 but sticks in ch12 on mg-string for 120 s ("Tug the string twice. Press Space or Enter, or tap, to pull it toward the centre"; counter "0 of 11"). playMini's `case 'mg-string'` (~line 452) holds ArrowDown, which is not a control. Make the bot play it the way a player does: press Space once per tug until the counter finishes, using the existing keyEvent/press helpers and the existing retry/skip handling (a "Skip the tugs" button exists, so a stuck game must still fall back to it). Check the mg-string game's source (src/game/minigames/string/) for the real controls; do not change game code.
## Acceptance
- [ ] `node tools/qa/run.ts play --local --max-ms 900000 --out ~/.scratch/qa/t1015` (run with run_in_background, no wait loops) gets past ch12 mg-string; report its exit code and every BUG line (later failures are separate findings, do not fix them).
- [ ] `corepack pnpm gate` exits 0.
