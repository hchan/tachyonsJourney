---
id: T-1674
title: Tests pin the four DOM font callers to displayFontCss()
kind: test
status: ready
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: [T-1672]
files: [src/game/ui/DialogueBox.test.ts, src/game/ui/FactCardView.test.ts, src/game/ui/ChapterOpeningCard.test.ts, src/game/ui/ChapterRecapCard.test.ts]
---
## Goal
The T-1672 review found a test gap. If DialogueBox (speaker), FactCardView (title), ChapterOpeningCard (heading) or ChapterRecapCard (heading) went back to `displayFontStack()`, no test would fail, and a mid-chapter Plain font toggle would quietly stop working on DOM text. In each of the four test files, add one case asserting that the element's `style.fontFamily` starts with `var(--tj-display-font`. Test files only; if a source change is needed, STOP and report.

## Acceptance
- Fails first: temporarily point one caller back at `displayFontStack()` and show that its new test fails. Do not commit that flip.
- Whole-folder vitest on src/game, typecheck and lint pass.
