---
id: T-1513
title: docs: chapter 10 is approved, drop "draft awaiting owner review"
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/GAME-DESIGN.md, docs/MINIGAMES.md, docs/story/CAST.md, docs/story/MINIGAME-PLAN.md]
---
## Goal
T-1510 marked chapter 10 `approved` (owner, 2026-12-17). Four docs still call it a draft awaiting review:
- docs/GAME-DESIGN.md:54 ("Chapter 10 is a `draft` chapter ... awaiting owner review")
- docs/MINIGAMES.md ~line 90 ("Its copy in the scene is marked draft for the owner")
- docs/story/CAST.md:16 (Ingrid row: "the draft chapter 10", "awaiting owner review")
- docs/story/MINIGAME-PLAN.md:58
Reword each to say approved by the owner (2026-12-17). Do not touch README.md, ch11 or ch12 comments. Check the MINIGAMES.md claim against the scene code (`git grep -n "draft" src/game/minigames/redshift`) and fix or drop it only if the code no longer says draft.
