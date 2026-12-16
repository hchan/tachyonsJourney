---
id: T-1424
title: Document the short-screen Title layout (T-1418)
kind: docs
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [docs/UI-SCALE.md]
---
## Goal
Add a short section to `docs/UI-SCALE.md` (read it first; if it is the wrong home, stop and report): below 700 px tall the Title button list wraps into columns of about three buttons and the root scrolls, with the heading still reachable ("safe" centring); desktop keeps one column. The jsdom test only checks the styles set; the real check is `qa matrix` at 844x390@3. Describe only what `src/game/scenes/TitleScene.ts` does.
