---
id: T-2112
title: String game steering tests fail when run without the tests before them
kind: bug
status: ready
chapter: ch12
parent: none
priority: low
size: S
model: sonnet
depends: [T-2096]
files: [src/game/minigames/string/StringGame.test.ts]
---

## Goal

`corepack pnpm exec vitest run src/game/minigames/string/StringGame.test.ts -t "visibly moves his picture for Down and Up"`
fails all 5 cases, although the whole file passes. It did so before T-2096 as well. Something those tests rely on is set
up by an earlier test in the file and not by their own helper. For 1280x720 the failure is that Tachyon does not come
back to the same resting height after a key is released.

## Acceptance

- [ ] The command above passes, and so does the whole file.

## Notes / DO NOT

- The cause has not been looked into. Do not loosen the assertions to get green.
