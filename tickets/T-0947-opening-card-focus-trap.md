---
id: T-0947
title: Chapter opening card keeps Tab focus on its Continue button
kind: bug
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/ChapterOpeningCard.ts, src/game/ui/ChapterOpeningCard.test.ts]
---
## Goal
The card sets `aria-modal` (~37) but `onKey` (~21-25) only handles Enter/Space, so Tab leaves the modal. Catch Tab and Shift+Tab, preventDefault, keep focus on the button (one-button pattern in `CreditsPanel.ts` ~92-97). Listener removed on destroy as now.
## Acceptance
- [ ] Test (fail first): a Tab keydown is defaultPrevented and focus stays on the button; same for Shift+Tab.
- [ ] `corepack pnpm gate` exits 0.
