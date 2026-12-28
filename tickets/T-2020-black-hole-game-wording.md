---
id: T-2020
title: Black hole game words match the real orbit and the lit path
kind: task
status: ready
chapter: ch06
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1975]
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/miniGameLines.ts, src/story/miniGameLines.test.ts, src/game/minigames/timing/TimingRingGame.test.ts]
---

## Goal

T-1975 gave Tachyon a real orbit and lit the stretch of path where a tap counts. The science check of that ticket found
one line that no longer fits and three older lines that are not quite right. Change only these strings. The wording is
delegated to the main session; show the owner the before and after.

| Where | Now | New |
|---|---|---|
| `miniGameLines.ts`, `timingOnTimeLine` | The ring gets smaller. | The lit path gets shorter. |
| ch06 mission | Help Tachyon swing away before he reaches the black hole's horizon, the edge of no return. | Help Tachyon swing clear of the black hole's horizon, the edge of no return. |
| ch06 howToPlay | Each time he is as far out as he goes, tap or press Space; three good taps set him free! | When he is far out, on the lit part, tap or press Space; three good taps set him free! |
| `ch06.escape.1` | Real black holes let nothing out, not even light. | Nothing gets out from inside a real black hole's edge, not even light. |
| `ch06.escape.2` | Phew! Not even light gets out of there, but I did! | Phew! That was close to the edge, but I got away! |

Why: his orbit never reaches the horizon, and only what is inside the horizon cannot get out.

## Acceptance

- [ ] The five strings read as in the table; the rest of each line is unchanged.
- [ ] Existing tests that quote the old words are updated to the new ones, not loosened.
- [ ] `science-fact-checker` and `dialogue-tone-editor` are run by the main session before landing.
- [ ] The words still fit at 1280x720, 640x360 and 480x270, normal and largest text (pictures).

## Notes / DO NOT

- Ids, tags and the hint stay as they are. No code changes beyond the strings.
- If another file quotes an old line, stop and report it.
