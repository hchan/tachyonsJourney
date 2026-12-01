#!/usr/bin/env node
// PreToolUse hook on Bash: rejects a command containing a bare `until`/`while ... do sleep` loop (exit 2, message on stderr).
// Replacement: run_in_background (you are notified on exit) or the Monitor tool.
// Stdin is the hook JSON payload. Fails open on unreadable input. See .claude/rules/wait-loops.md.
import { findBare } from './bare-sleep-loop.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) raw += chunk;
let cmd = '';
try {
  const v = JSON.parse(raw)?.tool_input?.command;
  cmd = typeof v === 'string' ? v : '';
} catch {
  process.exit(0);
}
if (!findBare(cmd)) process.exit(0);
process.stderr.write(
  'wait-loops: BLOCKED a bare shell until/while loop that sleeps (such loops can leak for hours). ' +
    'Use run_in_background (you are notified when it exits) or the Monitor tool. See .claude/rules/wait-loops.md.\n',
);
process.exit(2);
