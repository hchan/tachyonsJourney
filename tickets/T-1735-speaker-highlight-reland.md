---
id: T-1735
title: The cast orb who is speaking glows on stage (re-land of T-1728)
kind: feature
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: [T-1726]
files: [src/three/cast/CastOrb.ts, src/three/cast/CastOrb.test.ts, src/three/cast/castMaterial.ts, src/three/stages/ChapterStage.ts, src/three/stages/ChapterStage.test.ts, src/game/ui/DialogueBox.ts, src/game/ui/DialogueBox.test.ts, src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
T-1728's work (commit 3a48ecf1 on branch t-1728, gate green) conflicts with T-1726 only in `castMaterial.ts`: both add a uniform (`uAccessory` landed; `uGlow` did not). Bring T-1728 over onto current master without merging the old branch.

## Acceptance
- [ ] `git checkout 3a48ecf1 -- ` the eight files other than `castMaterial.ts` (CastOrb.ts/.test.ts, ChapterStage.ts/.test.ts, DialogueBox.ts/.test.ts, StoryScene.ts/.test.ts).
- [ ] Re-add `uGlow` (uniform plus shader brightening) to `castMaterial.ts` by hand, beside `uAccessory`; see `git show 3a48ecf1 -- src/three/cast/castMaterial.ts`. Both uniforms work.
- [ ] Fails-first: with castMaterial unchanged, the CastOrb glow tests fail; after, all pass.
- [ ] Gate: pc-secrets, test, typecheck, lint, depcruise.

## Notes / DO NOT
- Never merge t-1728 or master into anything. Speaker behaviour as in T-1728: shared orbs (harry-and-helen, girl-tachyon), narrator and off-stage speakers light nobody; reduced motion is brightness only.
