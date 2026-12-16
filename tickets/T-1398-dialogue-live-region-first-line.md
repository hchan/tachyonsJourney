---
id: T-1398
title: Screen readers hear the first dialogue line and can re-read it
kind: fix
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: [T-1397]
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, src/game/screenReaderChapter.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
DialogueBox.ts ~116 adds the live region in the constructor and show()/beginLine() (~151) fills it in the same task, so screen readers often skip the first line; the box label is just 'Dialogue' (~67) and the visible text is aria-hidden (~110), so focusing the box reads nothing. Fill the live region one tick after it is added; point aria-describedby at a hidden copy of the current line plus the existing hint. Tests, failing first: live region empty straight after show() and holds the line after timers run; aria-describedby ids resolve to text containing the current line. Update DialogueBox.test.ts ~128 and the screenReaderChapter walk to flush timers. Update docs/ACCESSIBILITY.md. No story wording changes.
