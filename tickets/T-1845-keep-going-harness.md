---
id: T-1845
title: The test harness and the play-bot can press Keep going
kind: test
status: ready
chapter: all
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/game/minigames/testing/sceneHarness.ts, src/game/minigames/testing/sceneHarness.test.ts, tools/qa/suites/playthrough.ts, tools/qa/suites/playthrough.test.ts, docs/qa/PLAY-BOT.md]
---
## Goal
The next ticket makes a won mini-game stay on screen until the player presses a "Keep going" button (`[data-keep-going]`). Today a win moves the story on in the same call. Get the shared test harness and the play-bot ready first, so that change does not break every win test. This ticket changes nothing for players.

- Harness: reading `h.results` or `h.finishEvents` first calls the scene's optional `keepGoing()` method when it has one. Give it an opt-out, so a test can look at the results before the press.
- Play-bot: `playMini` in `playthrough.ts` clicks "Keep going" when it is on screen, before any other choice. Otherwise a won game would sit until its stuck or time cap.

## Acceptance
- [ ] A test with a stub scene that holds its win: reading the results releases it once; with the opt-out it stays held. Fails without the change.
- [ ] A bot-choice test with "Keep going" on screen next to other buttons. Fails without the change.
- [ ] Every existing win test and the play-bot tests still pass with scenes that have no `keepGoing()`.
- [ ] `docs/qa/PLAY-BOT.md` says the bot presses the button if there is one.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT edit `MiniGameScene.ts`; the next ticket does.
