---
id: T-2114
title: The Goldilocks game waits for the child's first move
kind: bug
status: ready
chapter: ch05
parent: T-1933
priority: high
size: S
model: sonnet
depends: []
files: [src/core/zone.ts, src/core/zone.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts, src/game/minigames/winSparkle.contract.test.ts, src/game/minigames/keyboardWin.contract.test.ts, src/game/minigames/retryLive.contract.test.ts]
---

## Goal

In the chapter 5 game (`hold` mode) the planet drifts from the first frame. With no key pressed at normal difficulty it
leaves the band after 2 s (0.1 at 0.05 per second) and the attempt fails 1.5 s later (`graceMs`). A child who is still
reading the instructions gets "Nearly! Have another go." after about 3.5 seconds.

Each attempt should hold still until the child first steers. Then it plays exactly as it does now.

## Acceptance

- [ ] In `hold` mode, a fresh attempt with no steering stays where it is for 60 s: no drift, no miss, no time counted
      towards the hold (so waiting cannot win either). A failing test comes first.
- [ ] The first non-zero steer (key, on-screen button, pointer, touch) starts it. After that, position, drift, time in
      the band, grace and both rounds are as before.
- [ ] A press too short for any frame to see, and a bare `click` on a steer button (voice or switch control), also start
      it, so a miss and then "Skip for now" can still be reached. A test pins both.
- [ ] The second hold of an attempt starts at once, as now. Try again and Try it easier wait again.
- [ ] `push` mode (chapter 4) is unchanged.
- [ ] A restart of the scene waits again; no listener is added.
- [ ] In a real browser: untouched for 15 s, still playing; then a win with the keys.

## Notes / DO NOT

- Keep the rule in `src/core/zone.ts` (pure), not in the scene.
- No new or changed wording, and no change to the speeds, band, grace or hold times.
- `tools/qa/suites/playthrough.ts` holds ArrowLeft as its first action, so it needs no change.
- `winSparkle` and `keyboardWin` contract tests only change `> 0.5` to `>= 0.5` in their chapter 5 scripts, so that they steer a planet that is
  waiting in the middle. Nothing in them is loosened.
- `retryLive.contract.test.ts` only drops `ch05.game` from `NO_KEY_PROBE`: a key press now changes a fresh scene, so the
  game gets the full Try again check. That is stricter than before.
