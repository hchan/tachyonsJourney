---
id: T-0144
title: Science and wording fixes, chapters 7-12 and endings
kind: content
status: ready
chapter: ch07-ch12
parent: none
size: M
model: sonnet
depends: []
files: [src/story/chapters/ch07-a-planet-called-earth.ts, src/story/chapters/ch08-dinosaurs-to-mammals.ts, src/story/chapters/ch09-smartest-man.ts, src/story/chapters/ch11-war-within-the-universe.ts, src/story/chapters/ch12-you-found-me.ts, src/story/endings.ts]
---
## Goal
Apply the science-fact-checker findings of 2026-11-30 for ch07-12. Owner approves the wording first. ch10 stays a placeholder.

- ch09:110-111: mission "Mix pull and push until the meter balances."; howToPlay keeps the 5 : 14 mark. See T-0089 for the ratio target.
- ch09:102: a game rule is not a science fact; move to mini-game help text.
- ch09:49 say general relativity; :64 "is said to have called"; :5 "One of the greatest scientists"; E = mc² everywhere (:10, :77, :78); :96 and ch11:99 same "show ... rounded" wording.
- ch11:123: tachyons are an idea from physics maths, never found; nothing known goes faster than light.
- ch11:45: "In 1998, astronomers found the stretching is speeding up..." and fix the era at :8.
- ch11:111 retag `established`; move "might be Einstein's constant" to a `best-idea` line.
- ch11:130-131 "a very distant star".
- ch07:66 "Heavy, fast things push hard."; ch08:36 drop "worth the wait".
- ch08:21 Goldilocks wording, if T-0143 has not already done it.
- endings.ts:40,45: "A slow Big Freeze is scientists' best guess today." Remove the word "Draft." from player-visible notes (lines 45/56/67/78).

## Acceptance
- [ ] Every changed line re-checked by science-fact-checker and dialogue-tone-editor.
- [ ] corepack pnpm gate green.

## Plan notes (2026-11-30, supersedes conflicting text above)
Blocked on owner approval of the wording. Files: ch07, ch08, ch09, ch11, ch12 chapter files, src/story/endings.ts, ch11 test, endings.test.ts; owns ch08:21; reports SCIENCE-NOTES rows to T-0143. No dependency on T-0143 (no shared files). ch10 untouched.

## Owner decision (2026-12-01)
Owner delegated approval 2026-12-01; apply the fact-checker wording as listed; science-fact-checker and dialogue-tone-editor must be clean.
