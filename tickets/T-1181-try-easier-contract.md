---
id: T-1181
title: Contract test: Try it easier still leads to Skip
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts]
---
## Goal
No contract test presses Try it easier. For every game: it shows after one miss, pressing it restarts in gentle mode without reporting a result, the button then hides, and the miss count carries over so Skip still appears at the second miss. Broken-stub self-check: a stub whose easier handler resets the count is caught.
