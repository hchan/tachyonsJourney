---
id: T-0369
title: "builder agent: kill only PIDs you started; never pkill, killall or pattern kills"
kind: process
status: done
chapter: none
size: XS
model: sonnet
depends: []
files: [.claude/agents/builder.md, tickets/done/T-0369-builder-no-pattern-kills.md]
---
## Goal
During T-0365 a builder ran `pkill -f "sleep 300"` to clean up test shims. That pattern can kill other sessions' processes on the shared laptop. Add a short rule to `.claude/agents/builder.md`:
- Kill only PIDs your own commands started, recorded when you started them.
- Never use `pkill`, `killall`, `kill` on a pattern, or kill a process group you did not create.
- Tests that start processes record their PIDs and kill them in teardown.
- If a stray process is left behind, report its PID; don't kill by name.

## Acceptance
- [ ] The rule is in builder.md, in the same style as the other rules there, in 4 lines or fewer.
- [ ] `corepack pnpm gate` passes (docs honesty test included).
