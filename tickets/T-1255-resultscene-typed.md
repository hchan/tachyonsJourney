---
id: T-1255
title: ResultScene test: typed element capture
kind: test
chapter: none
status: ready
priority: low
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.test.ts]
---
## Goal
Declare const made: Record<string, unknown>[] and push e directly instead of texts.push(e as never); map to String(e['textContent'] ?? ''). No as never or as unknown as left in run(); suite unchanged and green; typecheck and lint pass.
Never push. If a result needs a content or budget decision, allowlist or comment with a reason and report; do not edit game copy or raise a budget silently.
