---
id: T-1212
title: VOICE.md: fix stale speaker-name note
kind: docs
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [docs/story/VOICE.md]
---
## Goal
Line 47 says DialogueBox shows the raw speaker id and points to tickets/T-new-speaker-display-names.md. That shipped as T-0067: DialogueBox calls speakerName() from src/game/ui/speakers.ts. Edit that one line only to describe current behaviour and cite T-0067. No voice guidance changes; mention in the report that this is a code-behaviour line inside docs/story for the owner to glance at.
