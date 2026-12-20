---
id: T-1686
title: TrailerScene with DOM captions, skip and fades
kind: feature
status: ready
chapter: none
parent: T-0058
size: M
model: sonnet
priority: low
depends: [T-1685]
files: [src/game/scenes/setpieces/TrailerScene.ts, src/game/scenes/setpieces/TrailerScene.test.ts, src/game/scenes/setpieces/TrailerScene.memory.test.ts, src/game/scenes/keys.ts, src/game/scenes/lazyScenes.ts, docs/ARCHITECTURE.md, docs/REDUCED-MOTION.md]
---
## Goal
A lazy Phaser scene `SceneKey.Trailer` plays the T-1685 shots. Its init data is `{ reducedMotion: boolean, onDone: () => void }`. Read node_modules/phaser/skills/scenes/SKILL.md first.

- 3D: for each shot, mount a `ChapterStage` (src/three/stages/ChapterStage.ts) with that backdrop id through `ThreeHost.mountForScene`, and unmount the old one when the fade is fully black. Use a generation counter, so a mount that resolves after a swap or shutdown is disposed and never shown.
- Fades come from `fadeAlpha` (a black overlay or a camera fade driven by elapsed time); there are no cuts. Reduced motion is read at start and live through `REDUCED_MOTION_CHANGE_EVENT`.
- The caption is one DOM node with `aria-live="polite"`. A shot with a `tag` also shows a visible tag label next to its caption, in the same way chapter facts show theirs (.claude/rules/content-science.md: every fact is shown with a visible label). Reuse the existing label helper or wording; find how the story beats render tags. There is also a DOM Skip button of at least 44 px. A fresh key, click or tap, or Skip, ends the trailer. Copy the armed-skip guard from `BigBangScene` (T-1099), so the click that opened the trailer does not skip it. `onDone` is called exactly once (end or skip).
- On shutdown: remove the DOM nodes, listeners, timers and tweens, and unmount the stage.
- Register the key in keys.ts and the lazy loader in lazyScenes.ts in this same change (keys.test.ts requires both). Do not touch Director.ts or TitleScene.ts (T-1687).

## Acceptance
- [ ] Fails-first: TrailerScene.test.ts and TrailerScene.memory.test.ts fail before the scene exists.
- [ ] The memory test is modelled on src/game/scenes/EndingScene.memory.test.ts. `renderer.info.memory` equals the baseline after every shot swap, after a mid-shot skip plus shutdown, and after a late mount that resolves after shutdown.
- [ ] Tests: a tagged shot shows its tag label and an untagged shot shows none; every `TRAILER_SHOTS` backdrop is in `BACKDROP_IDS` (src/three/stages/backdrops.ts); `onDone` is called once on the end and once on a skip (never twice); the input that opened the trailer does not skip it; the DOM nodes are gone after shutdown.
- [ ] Green: keys.test.ts, setpieces/reducedMotion.contract.test.ts and photosensitivity tests. If a contract harness needs the init shape, STOP and report rather than editing it.
- [ ] Run whole-folder vitest, `corepack pnpm test`, typecheck and lint. Headless only. Run three-disposal-reviewer before landing (main session).

## Files extended
docs/ARCHITECTURE.md (TrailerScene row in the scene-key table) and docs/REDUCED-MOTION.md (TrailerScene row), because the docs-drift tests require them. Approved by the coordinator.
