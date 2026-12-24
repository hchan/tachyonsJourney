---
id: T-1734
title: Chapter 3 gets two more facts and two glossary words
kind: content
status: done
chapter: ch03-birth-of-gamma-ray
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/glossary.ts, src/story/glossary.test.ts]
---
## Goal
ch03 has only two facts (`ch03.fact.gamma`, `ch03.fact.star-core`). Add two (wording drafted by the main session, keep it exactly). Fusion is already covered by `ch02.fact.fusion`, so ch03 does not repeat it:
- `ch03.fact.long-trip` (established), title 'A slow way out': "Light made in the Sun's core bumps around inside for a very long time, thousands of years or more, before it gets out."
- `ch03.fact.cooling` (established), title 'Losing energy on the way': "Gamma rays made in the core lose a little energy each time they bump into something. By the time the light gets out, it is mostly light we can see."
Add both ids to ch03's `facts` beat. No glossary changes: `Nuclear fusion` and `Photon` already exist.

## Acceptance
- [ ] Fails first: a test (in `glossary.test.ts`, which is in `files:`) asserts ch03 has at least 4 facts and that fact titles are unique across all chapters.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise, and `corepack pnpm build` (story budget).

## Notes / DO NOT
- If a story-lint or length test fails, STOP and report; do not reword. science-fact-checker and dialogue-tone-editor run after landing.
