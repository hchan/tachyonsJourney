---
id: T-2037
title: The wormhole and the ending choice leave the focus in an open Menu
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: M
model: sonnet
depends: []
files: [src/game/scenes/setpieces/WormholeScene.ts, src/game/scenes/setpieces/WormholeScene.test.ts, src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, src/game/scenes/EndingChoiceScene.ts, src/game/scenes/EndingChoiceScene.test.ts]
---

## Goal

From T-1952. Both scenes load late and focus their own control while being created, even when the Menu is open. `PauseMenu` then ignores Escape and Tab. The ending choice has a second gap: it imports its panel after the scene has started, and pausing does not stop that import. Certain from the code, not yet seen in a browser.

Follow `TrailerScene` (`focusOwed` and the scene's `resume` event). The panel skips its focus while another dialog is open and offers a method that takes it; the scene calls that on resume.

## Acceptance

- [ ] A failing-first test for each scene, including the Menu opened while the panel is still loading.
- [ ] The `resume` listener is removed on teardown; two restarts work.
- [ ] Reproduced or ruled out in headless Chrome by holding the chunk (`*EndingChoicePanel*` for the choice).
- [ ] With no dialog open nothing changes.

## Notes / DO NOT

- No change to wording, layout or `Director.ts`.
