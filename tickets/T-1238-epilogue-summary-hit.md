---
id: T-1238
title: Epilogue summary toggle meets the 44px hit target
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/EpilogueCards.ts, src/game/ui/EpilogueCards.test.ts, src/game/ui/hitTarget.contract.test.ts]
---
## Goal
The <summary> that opens the Epilogue cards has no minHeight. Size it with HIT_CSS. Widen the hit-target contract's element pattern from buttons to also count summary, input and role=button (the dialogue box). Fails first: a test asserting summary style.minHeight equals the hit size, and the widened contract flagging EpilogueCards.ts. If widening flags other files, allowlist each with a reason and report; do not change colours, copy or scene code.
