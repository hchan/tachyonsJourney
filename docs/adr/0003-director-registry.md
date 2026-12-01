# ADR 0003: Director and chapter registry

Status: Accepted (owner, 2026-11-30)

## Context

The story is told in 12 chapters, and chapter 10 is not written yet (README.md). Each
chapter mixes story beats, a mission, a mini-game and science facts. The legacy
prototype chained screens by hand in `doNewScreen` (see `legacy/`), so adding, reordering
or skipping a chapter meant editing code in several places. Planning on 2026-11-30
wanted the flow to be data, with one owner of the control flow.

## Decision

- A `Director` (in `src/game`) walks a chapter registry. It is the only code that
  starts or stops chapter scenes.
- The registry is an ordered list of chapters, each with a stable string id.
- Display numbers ("Chapter 3") come from list order, not from the id. The missing
  chapter 10 is therefore a typed placeholder, not a hole in the numbering.
- Each chapter is a list of `StepRef`, one of: `story`, `setpiece`, `minigame`, `facts`.
- Steps refer to content by id; text and facts live in data (ADR 0006).

## Rejected alternatives

- Hard-coded scene chain like legacy `doNewScreen`: every new chapter edits control
  flow, and tests cannot walk the story without running scenes.
- Display numbers as ids: inserting or reordering a chapter would silently change
  saves, links and references; chapter 10 would force a gap.

## Consequences

- Adding a chapter is one data file plus one registry line; the registry file is shared
  and touched with care.
- Saves and analytics key on stable ids, so reordering is safe.
- The walking logic can be unit tested in `src/core` without Phaser.
- Scenes never call the Director directly; mini-games report through their contract
  (ADR 0004).
- A placeholder chapter must still be playable end to end (ADR 0004).
