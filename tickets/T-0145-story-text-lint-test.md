---
id: T-0145
title: Lint player-visible story text in a Vitest test
kind: task
status: dropped
chapter: all
parent: none
size: S
model: sonnet
depends: [T-0143, T-0144]
files: [src/story/story-text-lint.test.ts]
---
Superseded by T-0405 (2026-12-01).

## Goal
Walk `CHAPTERS` (beat lines; fact title and body; title, era; miniGame mission, howToPlay, hint) and every `ENDINGS` entry (title, lines, note). Flag:
- story or ending line over 25 words; fact body over 35 words
- `*`, `;)`, `??`
- words of 2+ capitals except whitelist DNA, ESA, DESI
- `miniGame.hint` without /try (it )?again/i
- `\bDraft\.` and `\bcozy\b`/i (use "cosy")
Violations are keyed `rule:fieldId`. The test fails on any key missing from `KNOWN_VIOLATIONS` and on any stale key, so the list only shrinks.

## Known violations today (22, from the 2026-11-30 planner run)
- long-line: ch04.escape.1, ch11.intro.3, ch12.string.1
- long-fact: ch06.fact.black-hole, ch11.fact.shares, ch11.fact.fate
- caps: ch01.spin.2 YES, ch03.garry.2 LOT, ch09.einstein.3 LOT, ch12.reunion.14 YES
- star: ch01.spin.2; qq: ch02.wedding.3; wink: ch04.cheer.5; cozy: ch01.wake.4
- hint: ch01.game, ch02.game, ch03.game, ch04.game
- draft: endings big-freeze, big-crunch, big-rip, no-end (note)

## Acceptance
- [ ] `corepack pnpm exec vitest run src/story/story-text-lint.test.ts` green with the allowlist
- [ ] Adding "cozy" to a line turns it red; a stale allowlist key turns it red
- [ ] `corepack pnpm gate` green

## Notes
- Test only, no data edits. Style fixes ride T-0143, T-0144 (which also covers endings.ts "Draft."); owner to say whether "YES"/"LOT" stay as emphasis and whether the hint wording rule is exact.
- Imports `CHAPTERS` and `ENDINGS` only; no shared file.

## Plan notes (2026-11-30, supersedes conflicting text above)
Runs after the wording fixes so the known-violations list is worked out once.
