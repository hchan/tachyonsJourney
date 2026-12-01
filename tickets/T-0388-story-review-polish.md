---
id: T-0388
title: Story polish from the science and tone reviews of T-0143 and T-0144
kind: content
status: ready
chapter: none
size: M
model: sonnet
depends: [T-0387]
files:
  - src/story/chapters/ch01-she-said-yes.ts
  - src/story/chapters/ch02-lost-and-alone.ts
  - src/story/chapters/ch03-birth-of-gamma-ray.ts
  - src/story/chapters/ch04-escape-into-the-vacuum.ts
  - src/story/chapters/ch06-circle-of-life.ts
  - src/story/chapters/ch08-dinosaurs-to-mammals.ts
  - src/story/chapters/ch09-smartest-man.ts
  - src/story/chapters/ch11-war-within-the-universe.ts
  - src/story/endings.ts
  - .claude/rules/content-science.md
  - src/story/chapters/chapters-1-4.test.ts
  - src/story/chapters/ch05-ch09.test.ts
  - src/story/endings.test.ts
  - src/story/chapters/ch11-war-within-the-universe.test.ts
---

## Goal

Apply the review findings of 2026-12-01. The owner delegated the wording decisions to the main session, and the main session has approved these. Find each line by its content, not its line number.

**Science (science-fact-checker)**
- ch09 era: Einstein was born in 1879, so make it "Late 1800s to 1930s, Earth" (or drop "was born" from the text).
- ch11 `ch11.fact.dark-matter`: tag `best-idea` → `established`. The evidence is established; what dark matter is remains unknown.
- Big Freeze fact tag (decided): keep the ch11 Big Freeze fact `best-idea`, since it's the leading idea. The ending cards stay `what-if`. Update `.claude/rules/content-science.md` to say exactly that.
- ch02 → ch03: add a bridging line, so children don't think ch03's younger star is the ch02 first star. For example: "Long after the first stars, Tachyon joined another wedding in a younger star."
- endings.ts Big Rip: make it distinct from the Freeze, e.g. "space stretched faster and faster until even galaxies and stars gently came apart." (what-if)
- ch01 mini-game text: no asteroids at the Big Bang. Use "Dodge the hot, glowing clumps as you try to keep up with her."
- ch11 line about never reaching the farthest galaxies: "Even light can never reach the farthest galaxies. The space between keeps stretching."
- ch03 "It slowly loses energy" → "Its energy gets shared out into many photons with less energy."

**Tone (dialogue-tone-editor)**
- ch06 black hole: "Far away, a much bigger star exploded. What was left became a black hole. Its edge is the event horizon. Past it, not even light gets out."
- ch09 relativity: "But gravity pulls everything together. Einstein's big idea about gravity is called general relativity. He added a mystery push to it, to keep the universe still."
- ch09 static fact ending: "...so the universe in his maths would stay still, neither growing nor shrinking."
- ch09 title: "One of Earth's greatest scientists".
- ch04: "Garry was a changed particle. On his long way out, he had shared most of his energy. Now he was a particle of green light."
- ch01: restore the pause: "And then ... it happened. Space itself began to grow. Everything rushed apart, even the Girl Tachyon."
- ch02 wedding: "We're getting married! Two little hydrogen atoms, side by side!"
- ch08: "It took a very, very long time ... but it was worth the wait. Much later, our own kind appeared: Homo sapiens."
- ch11 tachyon fact: "A tachyon is an idea from maths, and nobody has ever found one. As far as we know, nothing can travel faster than light. Tachyon is a story character."
- ch11 dark energy: "...Most scientists think a push is behind it. They call it dark energy..."
- endings.ts Big Freeze note: "Scientists think a slow Big Freeze is the most likely ending. Still, this story is a what-if, and nobody knows for sure."

Update any test that pins old wording. Keep the tags valid. Do not touch ch10. Do NOT run Prettier on files outside this list.

## Acceptance

- Every item above is applied, or listed in the report with the reason it was skipped.
- `corepack pnpm gate` exits 0.
- The main session re-runs science-fact-checker and dialogue-tone-editor after landing.
