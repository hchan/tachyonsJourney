---
id: T-0542
title: Accessibility contract test for the DOM panels
kind: task
status: ready
chapter: none
parent: T-0466
priority: high
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
Write one table-driven test over the `open*Panel(doc, host, opts)` functions for WordBook, Discoveries, FactBook, CosmicCalendar and Credits. Check that each panel has a dialog role and a label, every button has a name, focus starts inside the panel, Tab wraps around, and Escape closes it once, removes its DOM and gives focus back to the opener.
## Acceptance
- [ ] Fails first: a made-up panel with an unnamed button fails the check.
- [ ] All five real panels pass.
- [ ] `docs/ACCESSIBILITY.md` lists the contract.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Use the same fake DOM the existing panel tests use. Do not edit the panels. A panel that fails gets a `T-new-*` ticket.
