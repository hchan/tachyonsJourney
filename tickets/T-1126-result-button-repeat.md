---
id: T-1126
title: ResultScene: held Enter on the focused Next button, focus restore, comment order
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---
## Goal
From the T-1123 to T-1125 review. (1) The T-1124 repeat guard covers only the Phaser key path; a repeated Enter keydown on the focused Next button still becomes a click and advances cards. Add a keydown listener on the button that preventDefaults Enter and Space when ev.repeat (remove it in teardown). (2) Record document.activeElement in create and restore it in teardown if still connected and activeElement is body or inside the scene root. (3) Move the KeyRepeatEvent interface above the ResultScene doc comment. Acceptance: a repeat keydown on the focused button does not advance; fails first. Teardown leaves zero listeners after two restarts.
