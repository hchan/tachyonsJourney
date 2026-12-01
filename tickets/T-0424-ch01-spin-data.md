---
id: T-0424
title: Chapter 1 spin-pair data, tip, facts and step order
kind: content
status: ready
chapter: ch01
size: S
model: sonnet
depends: [T-0422]
files: [src/story/chapters/ch01-she-said-yes.ts, src/story/chapters/chapters-1-4.test.ts, src/story/story-text-lint.test.ts, src/story/lint-allow/ch01.ts, docs/SCIENCE-NOTES.md, docs/story/CHAPTERS.md]
---

## Goal

Owner decisions (2026-12-01): keep the dodge game; the new spin game happens inside the singularity, before the Big Bang.

- New step order: `ch01.wake` -> `ch01.spin` beat -> minigame `ch01.spin` -> Big Bang setpiece -> facts -> minigame `ch01.game` (dodge). Move narration lines so the story still reads in order (the Big Bang lines come after the spin game).
- `extraMiniGames: [{ id: 'ch01.spin', family: 'spin-pair', mission, howToPlay, hint, tip }]`. Mission like "Spin with the Girl Tachyon.", howToPlay like "Watch her spins, then do yours with the arrows.", a kind hint.
- `tip` (tag `established`), owner-approved meaning: "Your spins are linked. When hers is found UP, yours is found DOWN. No message travels between them, so this can't send signals faster than light."
- Facts: `ch01.fact.entangled` (established), `ch01.fact.no-signal` (established), `ch01.fact.inside` (what-if: tachyons spinning inside the singularity), added to the facts step. Ages 9-13, short sentences.
- Also add `art: { backdrop: 'bigbang-glow', props: [], cast: ['tachyon', 'tera'] }` to ch01 if the ChapterArt type allows those fields; otherwise skip and say so.

Do NOT run Prettier outside these files. No dependency changes. Run `corepack pnpm gate`. Then science-fact-checker and dialogue-tone-editor run.

## Acceptance

- Story-text lint and fact-tag tests pass (new strings must not add lint violations). Gate exits 0.
