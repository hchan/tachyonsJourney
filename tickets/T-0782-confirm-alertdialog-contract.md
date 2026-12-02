---
id: T-0782
title: Contract accepts role alertdialog so ConfirmDialog passes
kind: bug
status: draft
chapter: none
parent: none
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.a11y.contract.test.ts, docs/ACCESSIBILITY.md]
---
## Goal
ConfirmDialog is a KNOWN_GAP: "root has no dialog role". Its root is `role="alertdialog"` with aria-modal, label and description, which is correct for a yes/no question. Let the contract accept `dialog` or `alertdialog`, document it, and remove ConfirmDialog from KNOWN_GAPS.
