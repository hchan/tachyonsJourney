# ADR 0006: Story as typed data

Status: Accepted (owner, 2026-11-30)

## Context

The story and science content live today in README.md, as prose for 12 chapters (chapter
10 is not written). The legacy prototype held text inside Java code (see `legacy/`),
which mixes writing with logic and makes fact-checking hard. The audience is ages 9-13,
so science facts need review, and the same line must be findable from a test, a save
or a reviewer's comment. Decided in planning on 2026-11-30.

## Decision

- The story is typed TypeScript data: one module per chapter, `chNN-<slug>.ts`, each
  exporting one typed `Chapter`, collected in a registry (ADR 0003).
- Every line has a stable string id. Science facts are tagged so they can be listed
  and reviewed on their own.
- The data is seeded once from README.md, by hand or with a small script. After that,
  the data modules are the source of truth and README.md is background.
- No localisation now, but every string has an id so it can be added later without
  touching scene code.
- Data lives in `src/story`, which is pure (ADR 0005).

## Rejected alternatives

- Ink: a second language and runtime for branching we do not need (the story is mostly
  linear per chapter).
- Yarn Spinner: same objection, plus weaker TypeScript and web support.
- Parsing README.md at runtime: ties the game to prose formatting and ships a parser.
- Untyped JSON or YAML: no compile-time check of ids, tags or step references.

## Consequences

- The compiler and tests catch missing ids, bad step references and untagged facts.
- Writers edit TypeScript objects; a small review step covers fact accuracy.
- Duplicate content exists briefly (README.md and data) until seeding is done.
- Chapter 10 is a draft (T-0812) until the owner approves its story.
- Note (2026-12-19): chapter 10 was approved on 2026-12-17 and the other 11 chapters on 2026-12-19 (T-1663), so no chapter is a draft now. The decision above stands.
- Moving later to an external tool stays possible because ids are stable.
