---
id: T-0528
title: Fact book lists game tips of reached chapters
kind: feature
status: ready
chapter: all
size: S
model: sonnet
priority: normal
parent: T-0466
depends: []
files: [src/game/ui/FactBookPanel.ts, src/game/ui/FactBookPanel.test.ts]
---
## Goal
The fact book also shows `miniGame.tip` for each chapter the child has reached, with its tag label, so children who win first time still see tips.
## Acceptance
- [ ] A test fails without the change: a reached chapter's tip appears, and an unreached chapter's tip does not.
## Notes
If this needs `Director.ts` or a save-format change, stop and report.
