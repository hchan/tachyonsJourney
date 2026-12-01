---
id: T-0143
title: Science and wording fixes, chapters 1-6
kind: content
status: ready
chapter: ch01-ch06
parent: none
size: M
model: sonnet
depends: []
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/ch02-lost-and-alone.ts, src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/chapters/ch04-escape-into-the-vacuum.ts, src/story/chapters/ch05-goldilocks-zone.ts, src/story/chapters/ch06-circle-of-life.ts, docs/SCIENCE-NOTES.md]
---
## Goal
Apply the science-fact-checker findings of 2026-11-30 for ch01-06. Owner approves the wording first.

- ch03:7, ch04:53, ch06:43-58: Garry's star is a younger Sun-like star, not "the first star" (first stars lived millions of years and had no heavy elements for planets). Era: "A younger star, billions of years after the first ones."
- ch06:23: add a `what-if` fact: "Donum is a made-up planet. So far, Earth is the only place where we know life exists."
- ch01:8 era "The very start of the universe"; cut line 59 and keep 64.
- ch01:37 add `best-idea` fact (singularity, maths stops working, nobody knows). ch01:85 retag `established`.
- ch01:91 and ch06:101: say "as far as we know, nothing can travel faster than light"; tachyon is an idea from maths, never found.
- ch05:61 split into an `established` and a `best-idea` fact.
- ch06:58 "puffs off its outer layers" (not "shrinks"); ch06:63 mention light so ch06:68 "Not even light?" has setup; ch06:95 "event horizon".
- ch04:31 add "His energy got shared out along the way."
- ch02:37 and ch03:24: say hydrogen explicitly.
- ch08:21 (Goldilocks): liquid water could exist; helps life. Needs `best-idea` fact. Coordinate with the ch07-12 ticket (T-0144) so only one edits ch08.
- Add SN rows to docs/SCIENCE-NOTES.md (first-star mix-up, Donum).

## Acceptance
- [ ] Every changed line re-checked by science-fact-checker and dialogue-tone-editor.
- [ ] corepack pnpm gate green.

## Plan notes (2026-11-30, supersedes conflicting text above)
Blocked on owner approval of the wording. Files: ch01-ch06 chapter files, chapters-1-4.test.ts, ch05-ch09.test.ts, docs/SCIENCE-NOTES.md. The ch08:21 line moves to T-0144. science-fact-checker and dialogue-tone-editor must be clean.

## Owner decision (2026-12-01)
Owner delegated approval 2026-12-01; apply the fact-checker wording as listed; science-fact-checker and dialogue-tone-editor must be clean.
