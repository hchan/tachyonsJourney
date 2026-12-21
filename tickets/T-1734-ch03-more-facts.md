---
id: T-1734
title: Chapter 3 gets two more facts and two glossary words
kind: content
status: ready
chapter: ch03-birth-of-gamma-ray
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/story/chapters/ch03-birth-of-gamma-ray.ts, src/story/glossary.ts, src/story/glossary.test.ts]
---
## Goal
ch03 has only two facts (`ch03.fact.gamma`, `ch03.fact.star-core`); most chapters have more. Add (wording drafted by the main session, keep it):
- `ch03.fact.fusion` (established), title 'Fusion': "In a star's core, hydrogen atoms crash together so hard they join and become helium. That joining lets out energy, partly as gamma rays."
- `ch03.fact.long-trip` (established), title 'A slow way out': "Light made in the Sun's core bumps around inside for a very long time, thousands of years or more, before it gets out."
Glossary: `fusion` - "When small atoms squeeze together to make a bigger one, letting out energy." and `photon` - "A tiny packet of light." (skip any word that already exists).

## Acceptance
- [ ] Fails first: `glossary.test.ts` asserts every chapter has at least 3 facts (read from the registry) and that `fusion` and `photon` exist.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise, and `corepack pnpm build` (story budget).

## Notes / DO NOT
- If a story-lint or length test fails, STOP and report; do not reword. science-fact-checker and dialogue-tone-editor run after landing.
