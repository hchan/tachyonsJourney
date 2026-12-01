---
id: T-0464
title: Explore hub and title button
kind: feature
status: ready
chapter: all
parent: T-0458
size: M
model: sonnet
priority: normal
depends: [T-0459, T-0460, T-0461, T-0462, T-0463, T-0434, T-0440]
files: [src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, docs/LEARN.md, docs/BUNDLE-SIZE.md, docs/SCIENCE-NOTES.md]
---

## Goal

The only shared-file ticket in this epic. The hub `import()`s each panel on demand and passes it the data. TitleScene gets one new "Explore the universe" button and one `TitlePanels.explore` entry (copy the Fact book handler). Add calendar and discovery rows to `docs/SCIENCE-NOTES.md` (this is the only ticket that edits it), and update `docs/LEARN.md` and `docs/BUNDLE-SIZE.md`. Depends on T-0434 in case FactBookPanel or the shell is touched. Calendar and discoveries are open from the start; the Word book is always open (owner may revise).
Rules for this ticket: tests are written first and must fail before the code exists. Readable text is DOM text, not canvas text. Respect `prefers-reduced-motion` and the in-game setting (no motion when on). Every listener, timer, tween and DOM node is removed on teardown. Nobody can lose for good: no game over. Do NOT run Prettier outside these files.


## Acceptance

- [ ] tests fail first: the button exists, the hub opens and closes, `import()` is only called on click
- [ ] the build entry chunk grows by no more than 1 KB
- [ ] `corepack pnpm gate` exits 0
- [ ] docs-reviewer passes
