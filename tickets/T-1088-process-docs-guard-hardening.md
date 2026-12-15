---
id: T-1088
title: Harden the process-docs guard test (T-1082 review)
kind: test
chapter: none
parent: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [tools/ci/process-docs.test.ts]
---
## Goal
From the T-1082 code review (the test landed as 377fd72). Fix in tools/ci/process-docs.test.ts only.
1. Major, ~164-174: the mutation self-test uses String.replace on exact phrases in the live docs ('7 new red', 'exit 7', '[--max 20]', '--dry-run'). A correct rewording makes the replace a no-op and the test fails with no clue. Run the mutations on small inline fixture docs instead, or at least assert each mutated copy differs from the original with a message naming the missing phrase.
2. ~56-60, 105-106: only parse 'Exit codes:' lines that mention merge.
3. ~43-49: headerCodes must read only the header comment block of merge.ts, not any '// N text' comment later in the file.
4. ~90, 100: check flags as whole tokens (regex with a (?![\w-]) lookahead), not by substring.
5. ~89-101: also check flags named in prose, or state the narrower scope in the file header comment.
6. ~143-158: move the ticket-status check into check(), add a mutation (drop 'review' from TICKETS.md:18), anchor the README pattern to the schema line (/^\s+status: (.+)$/m), and say in a comment why tickets.ts is the source.
7. Nits: drop the duplicate existsSync at ~81; drop the unused exports.
Acceptance: node --test tools/ci/process-docs.test.ts passes, and each mutation still fails the checker.
