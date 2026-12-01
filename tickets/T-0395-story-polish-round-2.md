---
id: T-0395
title: Story polish round 2 from the tone and science re-reviews of T-0388
kind: content
status: ready
chapter: none
size: S
model: sonnet
depends: []
files:
  - src/story/chapters/ch01-she-said-yes.ts
  - src/story/chapters/ch03-birth-of-gamma-ray.ts
  - src/story/chapters/ch04-escape-into-the-vacuum.ts
  - src/story/chapters/ch06-circle-of-life.ts
  - src/story/chapters/ch09-smartest-man.ts
  - src/story/chapters/ch11-war-within-the-universe.ts
  - src/story/endings.ts
  - src/story/chapters/chapters-1-4.test.ts
  - src/story/chapters/ch05-ch09.test.ts
  - src/story/chapters/ch11-war-within-the-universe.test.ts
  - src/story/endings.test.ts
  - src/game/minigames/timing/TimingRingGame.test.ts
---

## Goal

The main session approved these wordings (2026-12-01; the owner delegated wording). Find each line by content.

- ch03 star-core fact: "...Its energy gets shared out into many smaller bits of light, called photons." (gloss the word "photons").
- ch01 spin line: "And then ... it happened. Space itself began to grow. We call it the Big Bang. Everything rushed apart, even the Girl Tachyon." If the box is too long, drop "itself".
- ch06 black hole: "Far away, a much bigger star exploded. It left a black hole, with a pull so strong that not even light gets out. Its edge is called the event horizon."
- ch11 intro dark energy box (keep to 3 sentences): "In 1998, astronomers found that space is stretching faster and faster. Most scientists think a push called dark energy is behind it. There is still lots to learn!"
- ch11 Tachyon's light line: "If the push keeps going, even light can never reach the farthest galaxies ... the space between keeps stretching. How amazing is that?"
- ch04 Garry: "...he had shared most of his energy with the star around him."
- ch09 `ch09.fact.ratio-real`: "In the real universe, dark matter and dark energy are close to 2 : 5 (Planck, 2018). But the push of dark energy is winning, so the universe is spreading out faster and faster." Keep `established`.
- endings.ts Big Rip note: say "Most scientists think this is unlikely", matching the Crunch card's note.

Keep every tag valid. Do not touch ch10. Update any test pinning old wording. Do NOT run Prettier outside this list. Report every player-facing string changed, before and after.

## Acceptance

- Each item applied or listed with a reason.
- `corepack pnpm gate` exits 0.
