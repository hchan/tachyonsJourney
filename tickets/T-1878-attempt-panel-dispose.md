---
id: T-1878
title: Shutting down a mini-game stops the attempt panel's layout watching at once
kind: cleanup
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1834, T-1852, T-1865]
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/keepGoing.contract.test.ts]
---
## Goal
Found in the T-1834 leak review. When a scene shuts down with the "Try again" or hint panel open, the panel's `ResizeObserver` and any queued frame are released only when the browser reports the panel's removal, a few frames later. If the stage is hidden at that moment the size does not change, so they are not released until garbage collection. Nothing builds up, but the project rule is that shutdown cleans up itself.

Also, from the T-1865 accessibility review (from reading, not tried in a browser): win, open Menu, then click the resting "Keep going" beside the dialog. The press is ignored, but focus moves to the button, so Escape no longer closes Menu and Tab is no longer held inside it.

## Acceptance
- [ ] A press on "Keep going" that is ignored because a dialog is open leaves focus inside that dialog, with a test that fails without the change.
- [ ] `AttemptPanel` has a `dispose()` that disconnects the observer and cancels the queued frame. `MiniGameScene` calls it when it resets its UI and on shutdown.
- [ ] A `MiniGameScene` test that fails without the change: with the panel open and a frame queued, the observer is disconnected and the frame cancelled as soon as shutdown runs, across two restarts.
- [ ] Calling `dispose()` twice is safe.
- [ ] Gate green.

## Notes / DO NOT
- Apart from that focus fix, no change to what the player sees or hears.
- `MiniGameScene.ts` is also edited by T-1865: build this one after it.
