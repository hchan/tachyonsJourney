---
id: T-1531
title: Motor push game wording for ages 9-13 (dialogue-tone-editor findings)
kind: code
chapter: ch09-smartest-man
status: ready
priority: normal
size: S
model: sonnet
parent: T-0054
depends: [T-1529]
files: [src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts]
---
## Goal
The dialogue-tone-editor review of ForceGame (T-1529). All text is a draft for the owner; use it as written.
- Intro: "A current is electricity flowing along a wire. A magnet makes an invisible pull around it, called a magnetic field. Put the two together and the wire gets a push! Use your left hand. Point your pointer finger from the magnet's N to its S. Point your middle finger the way the current flows. Your thumb shows the push."
- Hint: "So close! Hold up your left hand. Pointer finger: field, N to S. Middle finger: current. Thumb: the push."
- Correct-pick line: "Yes! The wire is pushed ${spoken direction}." (never "Right, ...": "right" is also a direction).
- Win line: "Yes! You found every push. Motors work just like this!"
- Progress label: "Pushes found: N of 5" (not "Right answers").
- After a miss the live region says the short hint, then only "Which way is the wire pushed?" (not the whole question again).
- Retry line: "Fresh start, let's go!"
## Acceptance
- Fails first: ForceGame.test.ts asserts the new correct-pick, win and progress strings and that no player-facing string contains "Right," or "Right answers".
- The gate is green. Fails-first proof only in a copy under ~/.scratch, never in place.
