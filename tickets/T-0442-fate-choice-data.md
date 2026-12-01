---
id: T-0442
title: Fate choice data (questions, options, teach cards)
kind: content
status: ready
chapter: ch12
parent: T-0441
size: S
model: sonnet
priority: high
depends: []
files: [src/story/endingChoices.ts, src/story/endingChoices.test.ts]
---

## Goal

Pure data for the "fate" choice, Phase Transition first. Local types only, so `src/story/types.ts` is not touched.

- Each option leads to another question, to an `EndingId`, or to `'continue'`.
- Proposed wording (owner may revise):
  - Q1: "Dark energy is the push that makes space stretch. What does it do next?" Answers: "Stays the same" (to Q2, teach card `best-idea`), "Grows stronger" (Big Rip, `what-if`), "Fades away, and gravity wins" (Big Crunch, `what-if`).
  - Q2: "Far in the future, the universe is cold and quiet. What happens next?" Answers: "It changes into something new, like water turning to ice" (continue chapter 12, Phase Transition), "It stays calm and quiet" (Big Freeze, `best-idea`), "New stars keep being born forever" (No End, `what-if`).
- Option order puts Phase Transition first; a missing or unknown choice resolves to it.
- Rip card must say "measurements have not shown this"; Crunch card must say "if it faded and turned around".
- Reading age 9-13, warm, kind wording.
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first, then pass
- [ ] every ending is reachable; the default resolves to `phase-transition`; every card has a tag; Freeze is `best-idea`
- [ ] science-fact-checker and dialogue-tone-editor pass
- [ ] `corepack pnpm gate` exits 0
