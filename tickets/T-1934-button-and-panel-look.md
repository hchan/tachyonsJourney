---
id: T-1934
title: One friendly look for buttons, dialogs and the dialogue box
kind: feature
status: ready
chapter: all
parent: T-1933
priority: high
size: M
model: sonnet
depends: []
files: [index.html, src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts, src/game/minigames/zone/ZoneBandGame.ts, src/game/minigames/zone/ZoneBandGame.test.ts]
---

## Goal

Buttons without their own style are the browser's grey boxes. Give every button one shared look in `index.html`: rounded, deep blue with a soft lighter edge, white text, and clear hover, pressed and disabled states. Use low specificity (`:where(button)`) so sizes and inline styles set by scenes still win. Dialogs and the dialogue box get matching rounded deep-blue panels, with the speaker's name set apart from the line. The page background becomes `#0B0E2A` instead of black. The two inline `rgba(239,239,239,0.6)` faded buttons (zone game, feedback panel) must read as faded in the new look.

## Acceptance

- [ ] Default buttons, dialogs and the dialogue box share the new look; text contrast is at least 4.5:1, and the button edge at least 3:1 against the page.
- [ ] Disabled buttons are visibly different and still readable.
- [ ] High contrast, focus ring and reduced motion behave as before.
- [ ] Button sizes (box, padding, font size) do not change, measured in a browser on the title, pause menu, a story scene and three mini-games.
- [ ] Tests pin the shared rule and the faded buttons; gate green.

## Notes / DO NOT

- Follow docs/art/STYLE-BIBLE.md: soft, round, toy-like; no lens flare, grain or strobing; no large saturated red. Tachyon has one eye.
- Take before and after screenshots at 1280x720 and look at them. "Before" pictures are in `~/.scratch/gfx/before/`; `~/.scratch/gfx/shots.ts` takes the same set (copy it, do not edit it).
- DO NOT change rules, hit areas, speeds, wording, focus order or text layout. Layouts at 640x360 and the largest text must still fit.
- DO NOT add dependencies, image files or a second renderer. Everything is drawn in code.
