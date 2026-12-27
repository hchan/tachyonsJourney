---
id: T-1985
title: Wobble the answered wire in the force game and keep the picture off the mission line
kind: bug
status: ready
chapter: ch09
parent: T-1933
priority: normal
size: S
model: sonnet
depends: [T-1957]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/game/minigames/keyboardWin.contract.test.ts]
---

## Goal

At the largest text, and at 480x270, the mission line lies over the top of the force game's picture (the top row of field marks, and an up or down wire), so both are harder to see. The thin lines before T-1957 did the same.

Also, after a right answer the next question's wire is already drawn when it wobbles along the push just made (found by reading `ForceGame.ts:481-493` and `:693` in the review of T-1957). After "Up", a new wire whose answer is "Down" bobs upwards, which a child could read as its push. Show the answered wire while it wobbles, then swap to the next question's picture.

## Acceptance

- [ ] During the wobble the picture shows the wire, current and field of the question just answered; the next question's picture appears afterwards. The words, the buttons and when the next answer is accepted do not change. If the words and the picture would then disagree for a moment, stop and report the choices.
- [ ] Under reduced motion the next picture appears at once. Leaving or retrying in the middle of the wobble leaves nothing behind.
- [ ] At 1280x720, 640x360 and 480x270, normal and largest text, the mission line does not lie over the wire or a field mark, or has a solid back that keeps it readable.
- [ ] A test that fails without the change; gate green.

## Notes / DO NOT

- DO NOT change rules, answers, hit areas, wording or focus order. The small-window layout from T-1930 keeps working.
- If the fix belongs in the shared mission line, stop and report.
