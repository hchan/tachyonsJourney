---
id: T-1187
title: Allgames retry check: fail early and share the skip threshold
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts]
---
## Goal
From the T-1181 review. A missing Try again button passes the hidden===false check, and a missing Skip still gets clicked. Return early when Skip is missing. Import the shared skip threshold instead of failedAttempts !== 2 if one is exported; otherwise note it in followups. Broken-stub self-check stays.
