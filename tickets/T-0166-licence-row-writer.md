---
id: T-0166
title: LICENSES.md parser, AI-row writer and review gate
kind: ci
status: ready
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tools/ci/asset-licences.ts, tools/ci/asset-licences.test.ts]
---
## Goal
parseLicences, appendRow (refuses duplicates, escapes |), aiRow(file, model, modelLicence, promptId, tool) with status ai-generated-unreviewed and Author 'made in repo by <tool>', setStatus(md,file,from,to). CLI: add, review <file> --by owner (only on a TTY, user types the file name back; refused when CI or CLAUDECODE is set). An agent can never reach cleared. Tests use temp copies under fs.mkdtemp(os.tmpdir()) with cleanup (CI has no ~/.scratch), never the real LICENSES.md.

## Acceptance
- [ ] Appended row parses back; duplicate throws; wrong 'from' throws; review without a TTY exits 1.
- [ ] Tests fail with the module removed. corepack pnpm gate green.
