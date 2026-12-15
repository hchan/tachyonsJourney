---
id: T-1242
title: DialogueBox explicit 44px minHeight; drop its hit-target allowlist entry
kind: bug
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, src/game/ui/hitTarget.contract.test.ts]
---
## Goal
The dialogue box is a role=button div with no explicit minHeight; T-1238 allowlisted it in hitTarget.contract.test.ts. Size it with HIT_CSS (minHeight only; no change to text, colours, layout width or copy). Fails first: a DialogueBox test asserting style.minHeight equals the hit size; then remove the allowlist entry so the contract passes without it. Check the box still looks the same: it is already taller than 44px in normal use, so minHeight must not change its rendered size.
