---
id: T-2102
title: Credits, chapter list and Explore clean up after a throwing open
kind: bug
status: draft
chapter: none
parent: none
priority: low
size: M
model: sonnet
depends: [T-2100]
files: [src/game/ui/CreditsPanel.ts, src/game/ui/CreditsPanel.test.ts, src/game/ui/ChapterSelectPanel.ts, src/game/ui/ChapterSelectPanel.test.ts, src/game/ui/ExplorePanel.ts, src/game/ui/ExplorePanel.test.ts]
---

## Goal

`openCreditsPanel`, `openChapterSelect` and `openExplorePanel` add a `keydown` listener to the document, append their
overlay and then focus, with no `try`. A throw from the append or the focus returns no handle, so the listener stays,
and after a focus throw so does the `aria-modal` overlay. While it is there the Title's click shield stays up, although
the Title says the panel could not open. T-2099 fixed the same thing in the Settings and Fact book panels: remove the
overlay and listeners, then rethrow, without calling `onClose`. Read from the code; not reproduced in a test.

## Acceptance

- [ ] Failing-first test for each panel: a throw late in the open leaves no overlay and no document listener.
- [ ] The error still reaches the caller, and `onClose` is not called.

## Notes / DO NOT

- A throw while the rows or buttons are being built leaves nothing on the page or the document.
