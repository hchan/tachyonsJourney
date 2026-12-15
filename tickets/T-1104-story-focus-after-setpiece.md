---
id: T-1104
title: Test: story step after a set-piece takes keyboard focus
kind: task
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: [T-1100]
files: [src/game/ui/DialogueBox.test.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
After show(lines) with at least one line, document.activeElement is the dialogue element (DialogueBox.ts:128). A StoryScene that is not the chapter's first story step focuses it during create, with no opening card. Acceptance: tests fail if the focus call is removed. Read node_modules/phaser/skills/scenes/SKILL.md first.
