---
id: T-1433
title: Panel-open contract presses each game's real keys
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/panelOpenInput.contract.test.ts, src/game/minigames/testing/sceneHarness.ts]
---
## Goal
T-1429's contract opens the panel with a forced `missed()` for 12 games, which skips each game's own lock, then clicks buttons that do not exist or are disabled, so it proves little for keyboard games. Add a harness helper that lists the keys a game listens for (its `keydown-*` registrations). Open the panel by pressing keys (`h.fireAllTimers()` first, to get past SpinPair's demo), then press every listened key and assert no second miss, no result, Skip still hidden. Covers spin, timing, barcode and both redshift ids.
Fails first: a stub game whose `keydown-SPACE` misses without checking the panel is caught by the check. Do not change any game's code; if a real game fails, stop and report.
