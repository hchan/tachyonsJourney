---
id: T-0969
title: Ending choice - a held Enter picks once and does not skip past Next
kind: bug
status: ready
chapter: ch12
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts]
---
## Goal
The choice buttons and the Next button have no key-repeat guard, so a held Enter can pick an ending and then press Next before the child has read the reveal. In the panel's own `listen` helper, add a `keydown` listener on each choice button and on Next that calls `preventDefault()` when `e.repeat` is true and the key is Enter or Space.
## Acceptance
- [ ] Tests (fail first): a repeated Enter keydown on a choice button and on Next is default-prevented; a single Enter is not; `destroy()` removes the new listeners.
- [ ] `corepack pnpm gate` exits 0.
