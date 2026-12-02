---
id: T-0881
title: Feedback panel accessibility fixes from review
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0829]
files: [src/game/ui/FeedbackPanel.ts, src/game/ui/FeedbackPanel.test.ts, src/game/ui/PauseMenu.ts, src/game/ui/PauseMenu.test.ts, docs/PLAYTEST.md]
---
## Goal
Fix the code-review points on T-0829:
1. While Feedback is open, set the Pause dialog inert (as Settings and the Fact book do with `setInert`) and clear inert before focus returns to the Pause Feedback button (call `onClose` before `previous?.focus()`, or add a hook).
2. Face buttons open with `aria-pressed` reflecting the chapter's latest saved rating.
3. Drop `aria-label` on the plain `<p>` holding the export code; present it as `<output>` or `<code>` introduced by the existing label. Any string goes in `FEEDBACK_TEXT`.
4. "This was confusing" records one note per panel opening (disable after press) so the status is meaningful.
5. Keep face buttons in their own array (not `buttons.slice(0, 3)`).
6. PLAYTEST.md:89 says the Pause menu *can* show a Feedback button; shell wiring is (planned).
## Acceptance
- [ ] Tests fail first: Menu -> Feedback -> one Escape leaves only Pause open with focus on its Feedback button; Pause dialog is inert while Feedback is open; a saved rating shows `aria-pressed="true"`; the export-code assertion compares the exact code (not `toContain('F')`); a second "confusing" press adds no note.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit the shell (`src/game/shell.ts` or wherever mountPauseMenu is called); the wiring is a separate ticket. No new strings outside `FEEDBACK_TEXT`; any new string is draft for owner.
