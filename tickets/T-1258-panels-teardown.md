---
id: T-1258
title: Panel teardown contract test
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/panels.teardown.contract.test.ts]
---
## Goal
Model on panels.a11y.contract.test.ts. For ConfirmDialog, SettingsPanel, FeedbackPanel, ChapterSelectPanel, RecapQuizPanel and TagQuizPanel: open, snapshot DOM node count and document/window listener counts, close or destroy, open and close again. After two cycles no panel nodes remain, add/remove listener counts balance, and key handlers no longer fire. A leaking panel is named in the failure.
Tests only (docs only edited where a claim is false, and only if the ticket lists them). If a real leak or bug turns up, do not fix it: stop, report it, and give a T-new-* follow-up. Do not touch Director.ts, copy or colours. Never push.
