---
id: T-2020
title: Black hole game words name the lit path
kind: task
status: ready
chapter: ch06
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1975, T-2021]
files: [src/story/chapters/ch06-circle-of-life.ts, src/story/miniGameLines.ts, src/story/miniGameLines.test.ts, src/game/minigames/timing/TimingRingGame.test.ts, docs/story/CHAPTERS.md]
---

## Goal

T-1975 lit the stretch of path where a tap counts, but the words still talk about the ring. Change only these three strings.

| Where | Now | New |
|---|---|---|
| `miniGameLines.ts`, `timingOnTimeLine` | The ring gets smaller. | The lit path gets shorter. |
| ch06 howToPlay | Each time he is as far out as he goes, tap or press Space; three good taps set him free! | When he is on the lit path at the far end, tap or press Space; three good taps set him free! |
| `ch06.escape.1`, first sentence | Real black holes let nothing out, not even light. | Nothing can leave a real black hole, not even light. |

`dialogue-tone-editor` and `science-fact-checker` have reviewed the wording. The first two use the tone review's words. The third was shortened after the first build: the whole line may have at most 25 words (story tests), and it has to fit the dialogue box at 640x360 with the largest text as well as the old line did.

## Acceptance

- [ ] The three strings read as in the table; the rest of each line is unchanged.
- [ ] Existing tests that quote the old words are updated to the new ones, not loosened.
- [ ] The words fit at 1280x720, 640x360 and 480x270, normal and largest text, no worse than before (pictures).

## Notes / DO NOT

- The owner's story spec (README, chapter 6) says Tachyon escapes the horizon because he is faster than light. Do not soften that: the mission, "But our story is a what-if...", `ch06.escape.2` and the tachyon fact card stay as they are.
- `docs/story/CHAPTERS.md` line 78 quotes the ch06 howToPlay line: update it to match.
- The "as far out as he goes" messages in `src/core/timingRing.ts` and the ch06 hint are still true: leave them.
- Ids, tags and the hint stay as they are. No code changes beyond the strings.
- If another file quotes an old line, stop and report it.
