---
id: T-0646
title: Cosmic calendar panel - zoom into the last minute (all of written history)
kind: feature
status: ready
chapter: all
parent: T-0458
size: S
model: sonnet
priority: high
depends: [T-0645]
files: [src/game/ui/CosmicCalendarPanel.ts, src/game/ui/CosmicCalendarPanel.test.ts]
---

## Goal

The panel already zooms from the whole year into 31 December, hour by hour. Add a third level, "The last minute", showing 23:59:00 to 23:59:59 second by second (grouped into 10-second rows), so a child can see that written history starts about 11 seconds before midnight and "Today" is the last second. This is the big "aha" of a cosmic calendar.

- The toggle becomes three steps: year, last day, last minute, with a "Back" step each way. Keep `aria-pressed` or switch to a labelled radio group; keyboard and screen reader must reach every level.
- One short intro line per level (DOM text, in `COSMIC_PANEL_TEXT`), for example "The last minute of the year. Every second here is about 440 years." Compute the "about N years per second" figure from `UNIVERSE_AGE_YEARS`; do not hard-code it.
- No animation (the panel has none); nothing to add for reduced motion. Every node and listener removed on destroy, as now.

Do NOT run Prettier outside these files.

## Acceptance

- [ ] Test (fails first): the last-minute level lists `written-history` and `today` (and `first-farms` is not in it), with seconds shown; focus stays inside the dialog when switching levels.
- [ ] The panel a11y contract test still passes.
- [ ] `corepack pnpm gate` exits 0.
