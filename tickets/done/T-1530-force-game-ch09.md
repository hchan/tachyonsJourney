---
id: T-1530
title: Put the motor push game in ch09 after the ratio game, with QA bot support
kind: code
chapter: ch09-smartest-man
status: done
priority: normal
size: M
model: sonnet
parent: T-0054
depends: [T-1529]
files: [src/story/chapters/ch09-smartest-man.ts, src/game/scenes/minigameMap.ts, src/story/chapters/bonus-games.test.ts, src/game/minigames/keyboardWin.contract.test.ts, src/game/minigames/ariaKeyshortcuts.contract.test.ts, src/game/minigames/reducedMotion.contract.test.ts, src/game/minigames/panelOpenInput.contract.test.ts, tools/qa/helpers.ts, tools/qa/suites/playthrough.ts, docs/qa/PLAY-BOT.md, src/game/minigames/frameMotion.contract.test.ts, src/game/minigames/a11y.contract.test.ts, src/game/minigames/winSparkle.contract.test.ts, src/game/minigames/heldKey.contract.test.ts, src/game/minigames/freeFirstMiss.contract.test.ts, docs/MINIGAMES.md, docs/KEYBOARD.md, tools/qa/helpers.test.ts, src/game/keyboardKeys.doc.test.ts, src/game/minigames/force/ForceGame.ts, src/game/minigames/force/ForceGame.test.ts, src/game/noGameOverMisses.doc.test.ts, docs/NO-GAME-OVER.md]
---
## Goal
The owner placed it on 2026-12-18: a second mini-game in ch09, right after `ch09.game` (the ratio game).
- ch09 steps: add `{ kind: 'minigame', miniGameId: 'ch09.force' }` after the `ch09.game` step, and an `extraMiniGames` entry with family `force-push`. `minigameMap.ts`: `'ch09.force': SceneKey.Force`.
- Text, draft for owner (keep it as written; science-fact-checker and dialogue-tone-editor run after landing):
  - mission: "Find which way the magnet pushes the wire."
  - howToPlay: "Look at the wire and the magnet, then pick the way the wire gets pushed. Tap or click a button, or use the keys 1 to 6 and Enter."
  - hint: "No worries, try again! Hold up your left hand. Pointer finger: the magnet's field, from N to S. Middle finger: the current. Thumb: the push."
  - tip `ch09.tip.compass` (established), title "Einstein's compass", body: "When Einstein was about five, his father showed him a compass. He was amazed that an invisible force kept the needle pointing the same way. Today the same kind of push between magnets and electric currents spins the motors in fans and toys."
- Add `ch09.force` rows wherever the contract tests list every mini-game id (the files above). In bonus-games.test.ts it is a chapter step, not bonus-only (only ch10.redshift is bonus-only).
- QA bot: the classifier returns `mg-force` for `[data-force-ui]`; `playthrough.ts` presses Skip when offered, else picks the button `forceOn` gives (or any button when it cannot read the question); add an `mg-force` row to docs/qa/PLAY-BOT.md (play-bot-doc.test.ts checks this).
- ForceGame.ts fixes found by the guards: a wrong pick goes through the shared miss panel (`missed()`, like Ratio) instead of the inline hint and Skip, picks are ignored while that panel is open, `e.repeat` is ignored on the answer keys, and keys 1-6 are written as literals the keyboard doc test can read. Keep the T-1531 wording; the hint shows in the shared panel.
## Acceptance
- Fails first: the ch09 step order test (or a new assertion in an existing ch09 or contract test) expects `ch09.force` after `ch09.game`; play-bot-doc.test.ts passes with the new row.
- The gate is green. No `corepack pnpm qa` run. Fails-first proof only in a copy under ~/.scratch, never in place.

## Owner
- 2026-12-18: the owner approved the ch09.force player text as is (mission, hint, tip, and the ForceGame intro and lines from T-1531).
