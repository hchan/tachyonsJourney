---
id: T-0917
title: Explore shows the friends you have met
kind: feature
status: ready
chapter: none
parent: none
priority: low
size: M
model: sonnet
depends: []
files: [src/core/friends.ts, src/core/friends.test.ts, src/game/ui/FriendsPanel.ts, src/game/ui/FriendsPanel.test.ts, src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts, src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
README (~:14-16) introduces a cast (Tera, Harry, Helen, Garry, Ingrid, Molly, Einstein...). Add a pure `friendsMet(save, chapters)` in `src/core/friends.ts` that lists characters from finished chapters' cast data (read existing data; do not add story fields), and a DOM `FriendsPanel` opened from ExplorePanel: name plus a one-line description taken from existing data. Real DOM text, focus trap/return like the other panels, 44 px targets, works at 200 % text.
## Acceptance
- [ ] Tests (fail first): friendsMet on empty/partial/full saves; panel opens/closes with focus return; the panel passes the a11y contract.
- [ ] `corepack pnpm gate` exits 0. (Main session runs code-reviewer and three-disposal-reviewer.)
## Notes / DO NOT
Do not edit src/story/types.ts, chapter files or TitleScene.ts. If a description is missing from data, show the name only.
