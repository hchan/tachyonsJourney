---
id: T-0863
title: EndingChoice panel overflows the viewport at 200 % text
kind: bug
status: ready
chapter: ch12
parent: T-0834
priority: high
size: S
model: sonnet
depends: [T-0834]
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, src/game/scenes/EndingChoiceScene.test.ts]
---
## Goal
`corepack pnpm qa textmax --local` reports the ch12 choice panel poking out of the viewport at Text size 'max' and not scrolling its buttons into reach: bottom edge 928px at 1280x720, 845px at 1024x768. Pause and Settings pass at both sizes. Make it fit (the panel has `maxHeight: 100%` of the ui-root, which is taller than the viewport) or scroll.
## Acceptance
- [ ] `corepack pnpm qa textmax --local` lists no EndingChoice problem.
- [ ] `corepack pnpm gate` exits 0.
