# Remote gate: run the gate on the GPU PC

Status: design only. The whole remote gate is `(planned)`. Nothing here exists yet, and nothing in this doc has been run on the PC.

Why: when the laptop is busy (several builders, a build, QA Chrome), `corepack pnpm gate` is slow and can push the load past the ceiling. The GPU PC is often idle between art jobs and can run the gate instead.

Connection details never appear in the repo. This doc and all code use the placeholder `<gpu-host-alias>`; the real alias lives in the gitignored local config read by `tools/gpu/config.ts`. Run `node tools/ci/pc-secrets.ts` before committing any change here.

## Owner decisions (2026-12-01)

- Sync is a tar of `git ls-files -co --exclude-standard`, sent through the existing `Transport.put` (see `tools/gpu/transport.ts`; implementations in `tools/gpu/transport-ssh.ts` and `tools/gpu/transport-mock.ts`). Not rsync. (planned)
- The tar never contains `.env*`, `tools/gpu/local.json` or `.claude/settings.local.json`. The file list is filtered against these names after `git ls-files` and before `tar`. (planned)
- PC changes are user-local only: no sudo, ever. Node 22 or newer and git must already be present, or be installed user-locally under `$HOME` (planned; the installer is not designed here).
- Auto mode (planned) prefers the PC when the laptop's 1-minute load is above 20. It falls back to the laptop when the PC is unreachable, busy, or in quiet hours (23:00-07:00).

## Modes (planned)

| Mode     | Behaviour                                                                   |
| -------- | --------------------------------------------------------------------------- |
| `local`  | Run `corepack pnpm gate` on the laptop, as today.                           |
| `remote` | Run on the PC; if the PC refuses (unreachable, busy, quiet), fail loudly.   |
| `auto`   | PC when laptop 1-minute load > 20 and the PC accepts; otherwise the laptop. |

A fallback prints one line saying why (`unreachable`, `busy`, `quiet-hours`), never the host.

## PC layout (planned)

```
$HOME/tj-gate/<key>/          one checkout per key (branch or worktree slug)
$HOME/tj-gate/.pnpm-store/    shared pnpm store, passed as --store-dir
$HOME/.tj-cpu-gate.lock       the gate lock
```

- `<key>` is the ticket branch or worktree slug, sanitised to `[a-z0-9-]`.
- Each run replaces the tracked and untracked files in `<key>/` from the tar. Removed files are removed.
- The shared `--store-dir` means a second key installs from hard links, not the network.
- The sha256 of `pnpm-lock.yaml` is stored in `<key>/.lock-hash`. When it matches, `pnpm install --frozen-lockfile` is skipped. When it differs or is missing, install runs and the hash is rewritten after success.

## Lock (planned)

The gate takes its own lock, `$HOME/.tj-cpu-gate.lock`. It is not the GPU lane lock (`GPU_LANE_LOCK`, `$HOME/.tj-gpu-lane.lock`, in `tools/gpu/pc-lock.ts`), so a gate run never blocks an art job and an art job never blocks a gate. One gate at a time on the PC; a second caller sees "busy" and, in auto mode, falls back to the laptop.

## Guards (planned)

Checked on the PC before the run starts. Any failure means "busy" and the caller falls back (auto) or stops (remote).

- `MemAvailable` in `/proc/meminfo` at least 4 GB.
- PC 1-minute load at most 0.75 times the core count.
- Quiet hours 23:00-07:00 PC-local time: refuse, as the GPU runner already does (`EXIT_QUIET_HOURS` in `tools/gpu/pc-lock.ts`).
- The gate runs under `nice`, so the PC stays usable for its owner.

## Running and output (planned)

1. Preflight through the existing `tools/gpu/preflight.ts` path: reachable, guards pass, lock taken.
2. Build the tar, `Transport.put` it, extract into `$HOME/tj-gate/<key>/`.
3. Install if the lockfile hash changed.
4. Run `nice corepack pnpm gate` there through `Transport.exec`.
5. Stream stdout and stderr to the laptop as they arrive.
6. The remote script ends by printing `TJ_GATE_EXIT n`, where `n` is the gate's exit code. The laptop parses that line and exits with `n`. If the line is missing (connection dropped), the laptop exits non-zero and says the result is unknown; it never reports green.
7. Release the lock, also on failure.

Every streamed line and every error goes through `redact()` from `tools/gpu/redact.ts` before it is printed or stored, so the host, user, key and paths with the home directory never reach the terminal log, the repo or a ticket.

## Tests that need git (planned)

The tar from `git ls-files` carries files, not history. These tests call git and need a real or at least shallow repository:

- `tools/ci/ci.test.ts`
- `tools/ci/land.test.ts`
- `tools/ci/merge-ticket.test.ts`
- `tools/ci/pc-secrets.test.ts`
- `tools/ci/gpu-config.test.ts`

Two options, to be decided when building:

| Option         | How                                                                                       | Cost                                                |
| -------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------- |
| Shallow `.git` | Add a shallow `.git` to the tar (`git clone --depth 1` shape) so these tests find a repo. | Tests that need history or other branches can fail. |
| Git on the PC  | Run `git init` and one commit of the extracted tree in `<key>/`.                          | Needs git on the PC; one extra second per run.      |

Recommended: git on the PC with a fresh `git init` and a single commit, since git is already a requirement. Tests that need real history stay laptop-only and are skipped on the PC with a named reason.

## Safety and privacy

- No sudo, no system packages, nothing outside `$HOME`.
- Nothing from `.env*`, the gitignored local GPU config or the local Claude settings file is sent.
- No host, IP, user, key, alias, distro or token in the repo, a log or a ticket; only `<gpu-host-alias>`.
- The remote gate is a convenience: a green gate on the PC counts as the gate, but only a green `master` is pushed, as in [OPTIMISTIC-CI.md](../OPTIMISTIC-CI.md).

## Open questions

- Where the implementation lives, for example a `remote-gate` script under `tools/gpu/` (planned), and its `package.json` script name.
- How to install Node 22 user-locally when it is missing.
- Whether `build` output is worth fetching back (probably not).
