---
id: T-1484
title: Docs - fix three stale statements in CHAPTER-FLOW, PLAYER-SHELL and GAME-DESIGN
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/CHAPTER-FLOW.md, docs/PLAYER-SHELL.md, docs/GAME-DESIGN.md]
---
## Goal
Verified against code (read both sides before editing):
1. docs/CHAPTER-FLOW.md ~l.44-47 "Not built yet" says nothing passes the mission to the pause menu (planned, T-0987). It is wired: src/game/shell.ts:119 `getMission: () => director.currentMission()`, PauseMenu shows "Your mission: ...". T-0987 is done/dropped. Remove the section and say in the "Continue, pause and leaving" part that the pause menu shows the running mini-game's mission.
2. docs/PLAYER-SHELL.md ~l.14 and l.33 say music is inert (planned, T-0042). src/game/audio/connectSynth.ts:90-94 applies volume, effectsOn and musicOn (synth.setMusicEnabled). Fix the Music row, delete the "(planned, T-0042)" bullet, and add rows for Sound, Effects and Volume to the settings table (docs/SAVE-FORMAT.md:24 lists the 7 settings).
3. docs/GAME-DESIGN.md ~l.25-30 step table lacks the `choice` kind (src/story/types.ts:104, EndingChoice scene, used by ch12) and says `setpiece` is only BigBangScene; src/game/Director.ts SETPIECE_SCENES picks WormholeScene for `wormhole`, else BigBangScene (match docs/CHAPTER-FLOW.md l.12-15).
Do NOT touch GAME-DESIGN l.55 or the D5 row: they depend on an owner decision (canonical ending vs ch12 choice).
Docs only. Docs describe only what exists. No host details. Run `corepack pnpm docs:planned`, the doc-reading tests under src/game/minigames and tools/ci that name these files, then the gate.
