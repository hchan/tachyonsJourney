---
id: T-0607
title: Full teardown tests for TimingRing and ColourPick
kind: task
status: ready
chapter: none
priority: low
size: S
model: sonnet
depends: [T-0562]
files: [src/game/minigames/timing/TimingRingGame.test.ts, src/game/minigames/timing/TimingRingGame.ts, src/game/minigames/colourpick/ColourPickGame.test.ts]
---
## Goal
Both games only test the registry listener today. Add "no DOM, listeners, timers or tweens after shutdown" and "a restart does not pile up" tests, using `sceneHarness` read-only.
- Edit `TimingRingGame.ts` only if a test finds a real leak.
- A ColourPick leak becomes a `T-new-*` ticket, because `ColourPickGame.ts` belongs to T-0562.
- Run `three-disposal-reviewer` on any change.
## Acceptance
- [ ] Each new test fails on purpose when its cleanup is removed.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files

Risks:
- T-0602 adds DOM to the fact-card screen, so T-0565's visual baselines may change. It must leave "Fact card" and Next/Continue unchanged for the tools/qa suites.
- T-0604 stays unused until a follow-up opens it from the Title screen or the Explore hub.
- T-0605 may find real gaps; those become follow-up tickets.
- Only T-0606 edits `docs/README.md` and only T-0602 edits `docs/LEARN.md`; keep it that way when you write follow-ups.
- The T-0466 epic lives only in `~/.scratch/tickets/`, not in `tickets/`, so `tickets:lint` may flag the `parent:` lines.
