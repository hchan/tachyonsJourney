---
id: T-0067
title: Show speaker display names in DialogueBox instead of raw speaker ids
kind: bug
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/ui/speakers.ts, src/game/ui/speakers.test.ts, src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts]
---
## Goal
`DialogueBox` shows `line.speaker` as is, so players see `girl-tachyon` or `harry-and-helen`, and the screen-reader text reads `narrator: ...`. Map speaker ids to display names ("Girl Tachyon", "Harry and Helen") and hide the label for the narrator. Where the map lives (story data vs UI) is an owner or planner choice; story data would touch `src/story/types.ts` (shared file). Found by T-0038 (docs/story/VOICE.md).

## Acceptance
- [ ] A test shows `girl-tachyon` renders as "Girl Tachyon" and the narrator line has no speaker label.
