---
id: T-1046
title: Reuse foundSummary in EndingsFoundList (remove the duplicate count)
kind: task
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/core/endingPath.ts, src/core/endingPath.test.ts, src/game/ui/EndingsFoundList.ts, src/game/ui/EndingsFoundList.test.ts]
---
## Goal
foundSummary ("2 of 5") in endingPath.ts is only called from its own test, while EndingsFoundList.setFound counts found endings itself and has its own endingsFoundSummary. Make setFound build its text from foundSummary(found) plus " endings found", keep the visible text the same, delete the duplicate. Test passes duplicates and an unknown id and expects the summary text.

Verify first that the gap still exists on master; if it does not, make no commit and report that. Acceptance: the new test fails first against today's state (or a mutated copy), then passes.
