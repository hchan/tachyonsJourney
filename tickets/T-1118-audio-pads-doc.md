---
id: T-1118
title: Docs: chapter pads, pad router and cue events in AUDIO.md
kind: task
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [docs/AUDIO.md]
---
## Goal
AUDIO.md says only one looping pad. Document src/core/audio/pads.ts (CHAPTER_PADS), src/game/audio/padRouter.ts (connectPadRouter, PadFlowEvent) and src/core/audio/cueEvents.ts (SOUND_CUE_EVENT, SOUND_CUE_STOP_EVENT, BIGBANG_CUE_GROUP, OutcomeCueId): which pad plays per chapter, which Director flow events change it, how a scene emits a cue. Verify every name against the code. Acceptance: audioDoc and docs-links tests pass.
