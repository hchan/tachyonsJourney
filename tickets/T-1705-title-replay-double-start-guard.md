---
id: T-1705
title: Title - guard chapter replay and bonus game picks against a double start
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: XS
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Continue, New game and the trailer button check and set `leaving` (`TitleScene.ts` line 596) because scene stops are queued to the next frame. The chapter pick (`onPick`, near line 726) and the bonus `onPlay` (near line 574) do not, and ignore the result, so a fast second press can start a second scene or override the replay with the real save, and a failed replay shows nothing.

Fix: in both, return if `leaving`; set `leaving` from the director call's result; on failure show the existing failure status text (`TITLE_TEXTS.chaptersFailed` for replay; keep the bonus's existing message).

## Acceptance
- [ ] Fails first: with a fake director whose `replayChapter` returns true, call `onPick` then `onContinue`; expect `begin` not called and `replayChapter` called once. Same shape for the bonus path.
- [ ] `corepack pnpm test`, typecheck, lint and depcruise pass.

## Notes / DO NOT
- No text changes; if a new status string is needed, STOP and report.
