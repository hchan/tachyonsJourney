---
id: T-1418
title: Title buttons fall off a 390 px tall viewport when a save exists
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
At 844x390@3 the Credits and Erase save buttons leave the viewport (qa matrix, 2026-12-15). buildTitleDom stacks up to 8 buttons in one centred column with no wrap or scroll, needing about 480 px of height. Make every button reachable at 390 px height, by wrapping the list into rows or clamping the font and gaps to the viewport height, or letting the list scroll. Keep touch targets at least 44 px, keep tab order and focus visibility, keep DOM text, and leave the desktop look unchanged at 1280x720 unless it must change (say so if it does). Read node_modules/phaser/skills/scenes/SKILL.md first. jsdom has no layout, so the unit test can only assert the styles you set (for example a max-height or wrap); fails first on that. Report that qa matrix at 844x390@3 is the real check and was not run in the builder. Run three-disposal-reviewer afterwards (listeners and DOM removal on shutdown).
