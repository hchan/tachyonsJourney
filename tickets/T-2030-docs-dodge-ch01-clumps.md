---
id: T-2030
title: Docs say the ch01 dodge game has asteroids, but its hazards are hot clumps
kind: docs
status: draft
chapter: ch01
parent: none
priority: low
size: S
model: haiku
depends: []
files: [docs/story/CHAPTERS.md, docs/art/ASSET-LIST.md, docs/art/GPU-ART.md]
---

## Goal

Some docs still give ch01 asteroids, while the game calls its ch01 hazards hot clumps (T-1949). Check each against what the code draws and correct it: the dodge row of the mini-game families table in `docs/story/CHAPTERS.md` ("Steer past asteroids toward a goal", ch01 and ch11), the ch01 "Asteroids" row in `docs/art/ASSET-LIST.md`, and the "ch01, ch11" asteroid rows in `docs/art/GPU-ART.md`.

## Acceptance

- [ ] No doc says the ch01 dodge game has asteroids; ch11 keeps them.

## Notes / DO NOT

- Docs only. Do not change code or story text.
