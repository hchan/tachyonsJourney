---
id: T-1129
title: ConfirmDialog: ignore held Enter/Space and guard focus restore
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/ui/ConfirmDialog.ts, src/game/ui/ConfirmDialog.test.ts]
---
## Goal
no.focus() runs on open so a held Enter or Space auto-repeats and clicks No; close() calls previous?.focus?.() unguarded. preventDefault on repeat Enter/Space; restore focus only if previous.isConnected and activeElement is in the dialog or body. Acceptance: repeat Enter keydown on No does not fire onNo; a detached opener gets no focus call. Fails first.
