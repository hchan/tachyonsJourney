---
id: T-1180
title: Shame-word check over strings written in scene code
kind: test
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1179]
files: [src/game/minigames/kindWords.contract.test.ts]
---
## Goal
noGameOver.test.ts bans only five phrases and copy checks read story data only. Scan player-visible strings in src/game/minigames/** and src/game/scenes/ResultScene.ts (textContent assignments, button(doc, '...') labels, aria-label) with the T-1179 pattern. Internal state names like missed or failed are not player text: match only player-visible strings. Any real hit (for example 'Oops! Back to the last ledge' in PlatformerGame.ts) goes in an allowlist with a reason and is listed in followups for the owner (wording is the owner's; do not edit game copy). Self-check: a fixture with textContent = 'Wrong!' fails.
