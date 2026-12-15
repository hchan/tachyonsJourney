---
id: T-1058
title: Loosen brittle checks in the new doc tests
kind: test
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/learnDoc.test.ts, src/game/privacyDoc.test.ts, src/game/playerShellDoc.test.ts]
---
## Goal
Review nits on T-1053/1054/1055: learnDoc drift replace should target '| Word book' not padded 'Word book  '; privacyDoc: add EventSource and a 'fetch\s*(' form to the network regex, scan .js/.mjs too, and drop the unused export of checkPrivacyDoc; playerShellDoc: match Director methods by definition (e.g. /^\s+pause\(\): void/m), loosen the Escape/P regex so quote style or a switch does not break it, add a drift case that edits the doc ('Escape or P'), and drop the unused export of its check function. Do not edit docs or non-test source.

Acceptance: a test fails first against today's state (or a mutated copy), then passes.
