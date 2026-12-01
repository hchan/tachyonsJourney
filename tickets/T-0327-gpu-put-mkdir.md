---
id: T-0327
title: SshTransport.put creates the remote directory first
kind: code
status: ready
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tools/gpu/transport-ssh.ts, tools/gpu/transport-mock.ts, tools/ci/gpu-transport.test.ts, tools/ci/gpu-runner.test.ts]
---
## Goal
`SshTransport.put` runs `cat > "$1"` on the PC and nothing creates the parent directory, so the first upload of a job (`tj-art/<job-id>/in/<path>`) may fail with "upload failed". Confirm, then make `put` create the parent directory (for example `mkdir -p` on the dirname) before writing. Keep the argv-only, no-shell-string style, and keep `MockTransport` in step.

## Acceptance
- [ ] A test fails before the change: `put` to a nested remote path whose directory does not exist.
- [ ] The path stays relative to the WSL home and is still checked as a safe relative path.
- [ ] Only placeholders in tests and docs (`<gpu-host-alias>`); no real host, IP, user or key.
- [ ] `corepack pnpm gate` passes.

## Notes
Found while writing `docs/art/GPU-TRANSPORT.md` (T-0164). Not confirmed against a real PC: the runner or the PC setup may already create the directory.
