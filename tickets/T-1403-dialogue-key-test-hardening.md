---
id: T-1403
title: DialogueBox key tests catch a double advance; no key capture after the last line
kind: fix
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1398]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
Review of T-1397: (1) FakeDoc.key in DialogueBox.test.ts:~292 never bubbles through the element, so a restored element listener would not be caught: fire element listeners first, then document listeners, assert text 'Two.' not 'Three.'. (2) the fake querySelector (~58) ignores its selector: match only the real OTHER_MODAL string. (3) reset FakeEl.active in beforeEach. (4) DialogueBox.ts ~212-223: add if (!this.line) return before the key check so Enter/Space are not preventDefault-ed after the last line. (5) comment at DialogueBox.ts:25 that .chapter-opening is destroyed before play(). Tests fail first where they can.
