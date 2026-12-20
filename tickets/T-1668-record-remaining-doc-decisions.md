---
id: T-1668
title: Record the 23 remaining design-doc decisions (recommended defaults, owner may veto)
kind: docs
status: ready
chapter: none
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1666]
files: [docs/GAME-DESIGN.md, docs/story/VOICE.md, docs/story/ENDINGS.md, docs/AUDIENCE.md, docs/ACCESSIBILITY.md, docs/SCIENCE-NOTES.md, docs/README.md]
---
## Goal
The owner told the main session (2026-12-19) to decide open questions with the recommended option and list them for veto. Move every remaining "Open decisions" item into the doc's "Decided" table, each with the decision, evidence and "decided 2026-12-19 under the owner's autonomy rule; owner may veto". Then set each doc's Status line and docs/README.md row to "current". Decisions (evidence from an Opus planner, verify each file:line before citing):
- D1: confirm the five pillars as written (src/core/progression.ts:62, src/core/contracts.ts:16). Also update GAME-DESIGN.md:7 "Open D1".
- D3: a skipped game is replayed by replaying its chapter from Chapter select (src/core/chapterSelect.ts:19-37, src/game/Director.ts:289-297); no per-game menu. Fix the stale "No chapter menu exists" text.
- D4: no extra reward for a no-skip win; every win gets the same kind line (src/game/ui/WinMoment.ts:1-7).
- V1: 20 words target, 25 hard cap enforced by lint (src/story/story-text-lint.test.ts:16), UK spelling (:80).
- V2: the narrator never addresses the player directly; general "you" is fine (ch12-you-found-me.ts:88).
- V3: Einstein has no spoken lines; he is narrated (ch09-smartest-man.ts:30-60).
- V4: keep the ch03 title joke (ch03-birth-of-gamma-ray.ts:6, approved 2026-12-19).
- E2: add SCIENCE-NOTES row SN-069 for the `no-end` ending, tag `what-if`, quoting the existing note in src/story/endings.ts:74-86; source and date columns like SN-068.
- E4 and A5: all five endings are reachable, softly worded, only when the child chooses (src/story/endingChoices.ts:51-98, T-0445).
- E6: no heart-moment count; dropped with T-0055.
- A1: made for a child playing alone; no parent gate.
- A2: guide of 10 to 15 minutes per chapter, not enforced (docs/PLAYTEST.md:136).
- A3: no younger mode; "Try it easier" and text sizes help (src/game/minigames/attemptPanel.ts:59).
- A4: keep "sacrifice" and harsh words out of story text; a lint guard is planned (T-1669, mark "(planned)").
- A6: keep the approved gentle, childlike crush framing (ch01-she-said-yes.ts:50, ch12-you-found-me.ts:156-161); the owner approved this text 2026-12-19 (T-1663).
- X1: no one-button mode; skip after 2 misses, "Try it easier" and keyboard-only wins cover it (keyboardWin.contract.test.ts).
- X2: keep "saved setting OR OS setting" (src/core/settings.ts:36-38).
- X3: rely on the screen reader; no text-to-speech (some browser voices use the network).
- X4: an opt-in Plain font setting is planned (T-1670, mark "(planned)").
- X5: already decided in code: gentle mode timing window never below 300 ms (src/core/timingRing.ts:13-14, T-0998).
- X6: always show the tier hint (src/game/ui/FactCardView.ts:15).
- X7: same yellow focus ring in every mode (index.html:99-110).
If any cited evidence does not hold, STOP and report rather than inventing.

## Acceptance
- `git grep -nE "open decisions?\)?$|; [0-9]+ open decisions" docs/README.md` and every "## Open decisions" section in the five docs are empty or removed (fails first).
- SN-069 exists with tag what-if. science-fact-checker and docs-reviewer afterwards.
- Whole-folder vitest on src/story, src/game and src/core, typecheck and lint pass.
