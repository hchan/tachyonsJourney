---
id: T-0946
title: One shared month-name list for chapter opening and calendar panel
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/core/cosmicCalendar.ts, src/core/chapterOpening.ts, src/game/ui/CosmicCalendarPanel.ts]
---
## Goal
Month names are defined twice (`chapterOpening.ts` ~10, `CosmicCalendarPanel.ts` ~59). Export `MONTH_NAMES` once from `src/core/cosmicCalendar.ts` (next to `MONTH_DAYS`) and import it in both. Keep chapterOpening lazily loaded: do not add a static import of chapterOpening anywhere (entry budget 32.5 kB; check `corepack pnpm -s build && node tools/ci/size-check.ts`).
## Acceptance
- [ ] `git grep -n "'January'" src` returns exactly one line.
- [ ] Existing chapterOpening and CosmicCalendarPanel tests pass; size-check passes; `corepack pnpm gate` exits 0.
