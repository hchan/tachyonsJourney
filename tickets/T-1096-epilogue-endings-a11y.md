---
id: T-1096
title: Epilogue other-endings list: name the panel and use a real list
kind: task
chapter: none
parent: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/EpilogueCards.ts, src/game/ui/EpilogueCards.test.ts, src/game/ui/panels.a11y.contract.test.ts]
---
## Goal
The panel is a bare details with no name; each ending's tier and found state are loose spans read as fragments. Name the panel, make the endings a real list, give each item an aria-label such as 'Big Freeze, best idea, found', and add EpilogueCards to the panels a11y contract test (fails first: missing today). Do not run alongside other tickets that edit panels.a11y.contract.test.ts.
