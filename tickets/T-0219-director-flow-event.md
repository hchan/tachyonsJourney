---
id: T-0219
title: Director onFlowChange event
kind: feature
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
Audio plan: Opus, 2026-11-30. Pure data in src/core/audio; Phaser/DOM glue in src/game/audio. Scenes never touch the synth; mini-games never call the Director. MASTER_CAP 0.25. No network.
Director.ts is single-writer. Add `onFlowChange(fn): () => void`, emitting `{kind:'chapter', chapterId}` from play() (covers replay), `{kind:'title'}` from exitToTitle(), `{kind:'ending'}` from show(). A throwing listener must not break the flow. No audio imports.

## Acceptance
- [ ] Tests: events arrive in order across a chapter, a replay and the ending; unsubscribe works.
- [ ] `corepack pnpm gate` green.
