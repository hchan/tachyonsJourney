---
id: T-0926
title: Show a chapter opening card with number, title, era and cosmic calendar date
kind: feature
status: ready
chapter: none
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/core/chapterOpening.ts, src/core/chapterOpening.test.ts, src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, tools/ci/size-check.ts, docs/BUNDLE-SIZE.md]
---
## Goal
The player never sees where or when a chapter happens: `Chapter.era` is unused in `src/game`. Before the first `story` step of each chapter, show a DOM card: "Chapter N: <title>", the `era`, and "On the cosmic calendar: <date>" from `COSMIC_EVENTS` (src/story/cosmicCalendar.ts) with a matching `chapterId` (earliest event when several match) via the existing calendar conversion in src/core/cosmicCalendar.ts; leave that line out when none matches. N comes from list order in `chapters/index.ts` (read only). The card waits for a Continue button (also Enter and Space); main-session decision 2026-12-01. Fade only; no motion with reduced motion on. New strings are draft for owner.
## Acceptance
- [ ] Fails first: `chapterOpening(<ch05>)` returns `{ number: 5, title, era, calendar }`; a chapter with no event gives `calendar: null`.
- [ ] StoryScene test: the card shows only before the chapter's first story step, then the lines play; it is removed on `shutdown` (`StoryScene.memory.test.ts` stays green).
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Read `node_modules/phaser/skills/scenes/SKILL.md`. Do not edit Director.ts, chapters/index.ts or types.ts. Main session runs three-disposal-reviewer and code-reviewer.
