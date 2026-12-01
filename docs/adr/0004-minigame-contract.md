# ADR 0004: Mini-game contract

Status: Accepted (owner, 2026-11-30)

## Context

Every chapter has a mini-game (README.md), and most are not built yet. The game is for
ages 9-13: nobody may lose for good, and a stuck child must be able to move on. The
legacy prototype (see `legacy/`) has no shared contract. Planning on 2026-11-30 wanted one contract so the Director (ADR 0003) can
run any mini-game, real or stand-in, without special cases.

## Decision

- Every mini-game extends `MiniGameScene`.
- Context goes in (chapter id, difficulty, assets); a result comes out through
  `finish()`, which may be called exactly once.
- Retry is built in. After 2 failed attempts a skip is offered. There is no game over.
- A mini-game never writes saves itself; the Director applies the result.
- A mini-game never calls the Director; it only reports through the contract.
- `PlaceholderMiniGame` stands in for unbuilt chapters (and the missing chapter 10),
  so the whole game is playable end to end from the start.
- Note: the base class is extracted after two concrete mini-games exist, not designed
  up front. The contract above is the intent; the code follows the real games.

## Rejected alternatives

- Free-form scenes: every mini-game would invent its own exit, retry and save
  behaviour, and the Director would need special cases.
- An ECS framework: large surface and learning cost for what is a small, uniform
  lifecycle; it does not help the kid-safety rules.

## Consequences

- Kid-safety rules (no game over, skip after 2 fails) are enforced in one place.
- Tests can drive any mini-game through `finish()` with a fake context.
- Each mini-game must clean up its listeners, timers and tweens on shutdown.
- Until two real games exist, the base class is allowed to be thin or duplicated.
