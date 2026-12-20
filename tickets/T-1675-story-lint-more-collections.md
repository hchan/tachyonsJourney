---
id: T-1675
title: Story text lint also checks quotes, glossary, discoveries, calendar and line sets
kind: test
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/story/story-text-lint.test.ts]
---
## Goal
src/story/story-text-lint.test.ts collects only the chapter files and ENDINGS. Add these to its `collectFields`: `ch.quote`, `line.spoken`, `GLOSSARY`, `DISCOVERIES`, `COSMIC_EVENTS`, `COSMIC_FUTURE`, `WIN_LINES`, `FUSION_LINES`, `ZONE_LINES`, `FATE_QUESTIONS` and `STRING_MEMORIES`. Use a walker that skips id or key fields, like the one in kindCopy.test.ts. Calendar bodies count as `fact`; the rest count as `other`. Add `LIGO` to the all-caps allow list with a reason (real acronym, src/story/discoveries.ts:201). Change no story text. Do not add failure-word checks: "lost" is used on purpose (decided 2026-12-19). If any other real line trips a rule, STOP and report it.

## Acceptance
- Fails first: a planted chapter `quote: 'a *b*'` and a planted glossary entry with `??` give `star:` and `qq:` findings. Both fail on today's master because neither field is collected.
- Whole-folder vitest on src/story and src/core, typecheck and lint pass. code-reviewer afterwards.
