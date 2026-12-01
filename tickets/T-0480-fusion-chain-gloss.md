---
id: T-0480
title: Explain proton and neutron in the fusion chain messages
kind: content
status: ready
priority: normal
chapter: ch03
parent: none
size: S
model: sonnet
depends: []
files: [src/core/fusionChain.ts, src/core/fusionChain.test.ts]
---
## Goal

The Star Kitchen merge messages in `fusionChain.ts` (for example line 99, "One proton turned into a neutron.") use "proton" and "neutron" without explaining them, which is hard for ages 9-13. Add a short gloss the first time each word appears, such as "(tiny bits inside an atom)". Keep each message to 25 words or fewer. Update tests that pin the text.

## Acceptance

- [ ] Before and after for every changed string in the report. Run dialogue-tone-editor.
- [ ] Tests fail first, then pass.
- [ ] `corepack pnpm gate` exits 0.
