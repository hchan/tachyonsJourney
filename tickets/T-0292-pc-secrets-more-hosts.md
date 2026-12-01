---
id: T-0292
title: pc-secrets catches CGNAT, mesh-VPN and local hostnames
kind: ci
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [tools/ci/pc-secrets.ts, tools/ci/pc-secrets.test.ts]
---
## Goal
code-reviewer (2026-11-30, T-0115): only RFC1918 and user@ip are caught. Add 100.64.0.0/10, `*.ts.net`, `*.local`, `*.lan` and ssh `Host`/`HostName` lines, with the existing placeholder exemptions. Fixtures use made-up values only.

## Acceptance
- [ ] A fixture per new rule fails; placeholders pass.
- [ ] `corepack pnpm gate` exits 0.
