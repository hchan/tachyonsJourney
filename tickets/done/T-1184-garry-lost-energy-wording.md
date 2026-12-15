---
id: T-1184
title: Owner to review "Garry has lost some energy" wording in the platformer
kind: content
chapter: none
status: dropped
priority: low
size: S
model: sonnet
depends: [T-1180]
files: [src/game/minigames/platformer/PlatformerGame.ts, src/game/minigames/kindWords.contract.test.ts]
---
## Goal
T-1180's shame-word scan found one hit: PlatformerGame.ts, "Garry has lost some energy. He is now ${st.phrase}." It describes Garry, not the child, so it is allowlisted. The owner decides whether to reword it; if so, edit the copy and delete the allowlist entry in kindWords.contract.test.ts.

Owner said "you decide" (2026-12-15). Decision: keep the wording and the allowlist entries as they are; they describe Garry or the game, not the child.
