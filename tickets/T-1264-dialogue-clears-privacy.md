---
id: T-1264
title: DialogueBox clears the privacy link
kind: code
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
The privacy link is fixed at bottom 8px with a 44px min height (covers 8 to 52px); DialogueBox sits at bottom 40px, so they overlap by about 12px and the centred wide box can cover the link or steal taps on narrow screens. Raise DialogueBox bottom so it clears the link (at least 56px, ideally calc with HIT_CSS and --ui-scale), update the comment, and add a test asserting the DialogueBox bottom offset is at least the link bottom plus min height. Also note whether min-height beating max-height 45% on short landscape viewports needs a guard; report only.
Layout and tests only: no story/science copy or colour changes. Never push.
