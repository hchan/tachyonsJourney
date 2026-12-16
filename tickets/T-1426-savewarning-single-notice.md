---
id: T-1426
title: SaveWarning mounts at most one notice per getter and dispose frees all
kind: code
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/ui/SaveWarning.ts, src/game/ui/SaveWarning.test.ts]
---
## Goal
A second failing `saveWarningGetter.get()` mounts a second notice and loses the first handle; a second successful `get()` replaces `wrapped`, so `dispose()` never removes the first wrapper's notice. Latent today (safeStorage calls the getter once). Mount at most once and make `dispose()` free everything it created.
Fails first: `get` throws twice, expect one notice in the host; call `get()` twice, make both wrappers fail `setItem`, `dispose()`, expect the host empty.
