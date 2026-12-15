---
id: T-1123
title: ChapterOpeningCard: ignore key repeat, restore focus on destroy
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
The document keydown handler treats Enter and Space with no ev.repeat check, so a held Enter from the previous screen skips the card. Ignore ev.repeat (still preventDefault). Also record document.activeElement in the constructor and restore it in destroy() if still connected (pattern: EndingChoiceScene.test.ts focus test). Acceptance: keydown Enter repeat:true does not fire onContinue, a following fresh Enter fires once; focus returns to the prior element after destroy. Fails first.
