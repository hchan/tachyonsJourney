# ADR 0005: Pure core and story

Status: Accepted (owner, 2026-11-30)

## Context

Planning on 2026-11-30 found the legacy prototype (see
`legacy/`) hard to test without the engine, with some motion
tied to frame count. We wanted logic that can be tested
quickly in Vitest and survives an engine or renderer change (see ADR 0001 and 0002).

## Decision

- `src/core` (state, rules, maths) and `src/story` (story data) are pure TypeScript.
- They import no `phaser`, no `three` and nothing from the DOM (`window`, `document`).
- The boundary is enforced by tools, not memory:
  - ESLint `no-restricted-imports` for `phaser`, `three` and the engine folders;
  - dependency-cruiser rules that fail on any import from `src/game` or `src/three`
    into `src/core` or `src/story`.
- Both checks run in the full gate. Never weaken them to get green; move the code.
- Dependencies point one way: `src/game` and `src/three` may use `src/core` and
  `src/story`, never the reverse.

## Rejected alternatives

- Convention only: it would erode under deadline pressure, and a violation would be
  found late, in review or never.

## Consequences

- Core and story tests run in plain Node, fast, with no canvas or mocks.
- Scenes stay thin: they read state and draw it.
- Some code needs an adapter at the boundary (for example time or random sources are
  passed in rather than read from the engine).
- The lint and depcruise configuration is part of the scaffold work and must exist
  before core code does (planned; tracked in `tickets/`).
- Evidence: planning on 2026-11-30; the rule is mirrored in CLAUDE.md.
