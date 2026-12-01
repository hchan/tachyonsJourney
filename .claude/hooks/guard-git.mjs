#!/usr/bin/env node
// PreToolUse hook on Bash: a `git commit` outside .claude/worktrees/<slug> asks the owner first.
// Builders commit only in their own worktree; pushes are an "ask" rule in settings.json.
// It only ever returns "ask" (stricter), never "allow". Fails open on unreadable input.
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { stripQuoted } from './bare-sleep-loop.mjs';

let raw = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) raw += chunk;
let payload;
try {
  payload = JSON.parse(raw);
} catch {
  process.exit(0);
}
const full = String(payload?.tool_input?.command ?? '');
const cmd = stripQuoted(full);
if (!/\bgit\b(\s+-C\s+\S+)?\s+commit\b/.test(cmd)) process.exit(0);

const unquote = (s) => s.replace(/^['"]|['"]$/g, '');
const dashC = full.match(/\bgit\s+-C\s+("[^"]+"|'[^']+'|\S+)/);
const cdFirst = full.match(/^\s*cd\s+("[^"]+"|'[^']+'|\S+)\s*&&/);
const target = dashC ? unquote(dashC[1]) : cdFirst ? unquote(cdFirst[1]) : '.';
const dir = resolve(payload?.cwd ?? '.', target);

let top = '';
try {
  top = execFileSync('git', ['-C', dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
} catch {
  // not a repo: fall through to ask
}
if (/\/\.claude\/worktrees\/[^/]+$/.test(top)) process.exit(0);

process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'ask',
      permissionDecisionReason: `git commit outside a worktree (${top || dir}): builders commit only in .claude/worktrees/<slug>`,
    },
  }),
);
