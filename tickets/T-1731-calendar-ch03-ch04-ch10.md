---
id: T-1731
title: Cosmic calendar events for ch03, ch04 and ch10
kind: content
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/story/cosmicCalendar.ts, src/story/cosmicCalendar.test.ts, src/core/chapterOpeningAll.test.ts]
---
## Goal
ch03, ch04 and ch10 open with no calendar date. Add three events (wording drafted by the main session; keep it exactly, bodies at most 35 words), in oldest-first order:

1. `star-factories`, yearsAgo 10e9, title 'Stars everywhere', tag established, chapterId ch03-birth-of-gamma-ray. Body: "About 10 billion years ago, galaxies were making new stars faster than ever. Deep inside each star, tiny atoms squeeze together and give off gamma rays."
2. `exploding-stars`, yearsAgo 9e9, title 'Stars scatter new atoms', tag established, chapterId ch04-escape-into-the-vacuum. Body: "Big stars do not last long. When they explode, they throw carbon, oxygen and iron out into space, and their light races away across the dark."
3. `runaway-galaxies`, yearsAgo 97, title 'Galaxies are rushing apart', tag established, chapterId ch10-the-runaway-galaxies. Body: "In 1929, scientists showed that far galaxies are moving away from us, and the further away they are, the faster they go. On our calendar, that is the last second of the year."

## Acceptance
- [ ] Fails first: `cosmicCalendar.test.ts` asserts ch03, ch04 and ch10 each have an event; `chapterOpeningAll.test.ts` adds literal date checks for ch03, ch04 and ch10 (whatever `chapterOpening` returns, recorded once) and the never-backwards test stays green without new pins.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise, and `corepack pnpm build` (story chunk budget).

## Notes / DO NOT
- If ordering, a word limit or the story budget fails, STOP and report; do not reword. science-fact-checker and dialogue-tone-editor run after landing.
