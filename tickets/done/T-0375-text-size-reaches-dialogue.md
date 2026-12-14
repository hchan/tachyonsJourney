---
id: T-0375
title: "The text-size setting resizes the story dialogue text"
kind: code
status: done
chapter: none
size: S
model: sonnet
depends: []
files: [src/game/shell.ts, src/game/shell.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, docs/ACCESSIBILITY.md, tickets/done/T-0375-text-size-reaches-dialogue.md]
---
## Goal
`StoryScene` reads the registry key `textScale` (`STORY_TEXT_SCALE_KEY`), but nothing sets it from `Settings.textSize`, so the text-size setting does not change the dialogue text (found by T-0374). Set the key from the saved settings at start and whenever the setting changes, and make an open story beat pick up a change. Keep the text DOM text. Update the gap line in docs/ACCESSIBILITY.md.

## Acceptance
- [ ] A test (fail first): each textSize value maps to a scale, the registry key follows a settings change, and StoryScene applies it.
- [ ] `corepack pnpm gate` passes.
