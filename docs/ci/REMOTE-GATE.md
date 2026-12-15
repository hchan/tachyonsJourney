# Remote gate: run the gate on the GPU PC

Status: the runner exists. `tools/ci/gate-remote.ts` (script `gate:remote`) picks local or PC, and `tools/gpu/remote-gate.ts` does the PC side through the injected `Transport`. Both are covered by unit tests with a mock transport (`tools/ci/gate-remote.test.ts`, `tools/ci/gpu-remote-gate.test.ts`). This doc does not claim that any run on the real PC has been confirmed; no such run is recorded in the repo. Items still not built are marked `(planned)`.

Connection details never appear in the repo. This doc and all code use the placeholder `<gpu-host-alias>`; the real alias lives in the gitignored local config read by `tools/gpu/config.ts`. Run `node tools/ci/pc-secrets.ts` before committing any change here.

## Current (what exists)

Run `corepack pnpm gate:remote [--pc|--local|--auto] [--setup-node] [--dry-run]`.

| Flag           | Behaviour                                                                                        |
| -------------- | ------------------------------------------------------------------------------------------------ |
| `--local`      | Run `corepack pnpm gate` on the laptop.                                                          |
| `--pc`         | Run on the PC; if the PC refuses (unreachable, busy, quiet), exit with that code.                |
| `--auto`       | Default. PC when the laptop 1-minute load is above `LOAD_THRESHOLD` (20); otherwise the laptop. |
| `--setup-node` | Allow the explicit user-local Node install on the PC when its Node is older than 22.             |
| `--dry-run`    | Print where the gate would run; open no transport and read no config.                            |

- Exit codes: the gate's own code; 2 for usage; 94 unreachable; 75 or 77 busy; 76 quiet hours (`EXIT_QUIET_HOURS`); 78 Node too old; 79 Node setup failed.
- In `--auto`, unreachable, busy and quiet-hours results (and a PC that is not configured) fall back to the local gate with one line saying why, never the host.
- Sync: `tar` of the working tree with `GATE_TAR_EXCLUDES` left out (`.env*`, tools/gpu/local.json, .claude/settings.local.json, `.git`, `node_modules`, `.scratch`, .claude/worktrees), sent with `Transport.put` (implemented in `tools/gpu/transport-ssh.ts`, with a mock in `tools/gpu/transport-mock.ts`). Not rsync. The packed path list is checked against the exclusions before sending.
- PC changes are user-local only: no sudo. Node 22 or newer must be present, or be installed under `$HOME/tj-gate/node` with `--setup-node` (version 22.23.5, `NODE_VERSION`, sha256 verified before extracting).
- The gate has its own lock, `GATE_LOCK` (`$HOME/.tj-cpu-gate.lock`), separate from `GPU_LANE_LOCK` (`$HOME/.tj-gpu-lane.lock`).
- Guards, checked on the PC through `lockedScript` in `tools/gpu/pc-lock.ts`: at least 4 GB `MemAvailable`, PC load at most 0.75 times the core count, quiet hours 23:00-07:00. The gate runs under `nice -n 10`.
- Output goes through `redact()` before it is printed.
- Handling of the tests that call git on the PC is `(planned)`, see below.

## Why

When the laptop is busy (several builders, a build, QA Chrome), `corepack pnpm gate` is slow and can push the load past the ceiling. The GPU PC is often idle between art jobs and can run the gate instead.

## Owner decisions (2026-12-01)

- Sync is a tar sent through `Transport.put` (see `tools/gpu/transport.ts`), not rsync. Implemented; the file list is the working tree with the exclusions above, not `git ls-files`.
- The tar never contains `.env*`, tools/gpu/local.json or .claude/settings.local.json. Implemented.
- PC changes are user-local only: no sudo, ever. Implemented.
- Auto mode prefers the PC when the laptop's 1-minute load is above 20 and falls back to the laptop when the PC is unreachable, busy, or in quiet hours (23:00-07:00). Implemented.

## Modes

`local`, `remote` (flag `--pc`) and `auto` as in the table above. A fallback prints one line saying why (`unreachable`, `busy`, `quiet-hours`), never the host.

## PC layout

```
$HOME/tj-gate/<key>/          one checkout per key (run id)
$HOME/tj-gate/<key>.tar       the uploaded tar
$HOME/tj-gate/pnpm-store/     shared pnpm store, passed as --store-dir
$HOME/tj-gate/node/           user-local Node (only after --setup-node)
$HOME/.tj-cpu-gate.lock       the gate lock
```

- `<key>` is the run id (random by default), limited to letters, digits, `.`, `_` and `-`.
- Each run clears everything in `<key>/` except `node_modules` and `.tj-lock-hash`, then extracts the tar.
- The shared `--store-dir` means a second key installs from hard links, not the network.
- The sha256 of `pnpm-lock.yaml` is stored in `<key>/.tj-lock-hash`. When it matches and `node_modules` exists, `pnpm install --frozen-lockfile` is skipped. Otherwise install runs and the hash is rewritten after success.

## Lock

The gate takes its own lock, `GATE_LOCK` (`$HOME/.tj-cpu-gate.lock`). It is not the GPU lane lock (`GPU_LANE_LOCK`, `$HOME/.tj-gpu-lane.lock`, in `tools/gpu/pc-lock.ts`), so a gate run never blocks an art job and an art job never blocks a gate. One gate at a time on the PC; a second caller sees "busy" and, in auto mode, falls back to the laptop.

## Guards

Checked on the PC before the run starts. Any failure means "busy" and the caller falls back (auto) or stops (`--pc`).

- `MemAvailable` in `/proc/meminfo` at least 4 GB (`GATE_MEM_FLOOR_KB`).
- PC 1-minute load at most 0.75 times the core count (`GATE_CPU_FRACTION`).
- Quiet hours 23:00-07:00 PC-local time: refuse, as the GPU runner already does (`EXIT_QUIET_HOURS` in `tools/gpu/pc-lock.ts`).
- The gate runs under `nice`, so the PC stays usable for its owner.

## Running and output

1. Check the PC's Node (`TJ_NODE` line); install it only with `--setup-node`.
2. Build the tar, check it against the exclusions, `Transport.put` it to `tj-gate/<key>.tar`.
3. Under the gate lock and guards, extract into `$HOME/tj-gate/<key>/`.
4. Install if the lockfile hash changed.
5. Run `nice -n 10 corepack pnpm gate` there through `Transport.exec`.
6. Stream stdout and stderr to the laptop with each line redacted.
7. The remote script ends by printing `TJ_GATE_EXIT n`, where `n` is the gate's exit code. The laptop parses that line and exits with `n`. If the line is missing (connection dropped), the laptop exits non-zero; it never reports green.
8. The lock is released when the script ends.

Every streamed line and every error goes through `redact()` from `tools/gpu/redact.ts` before it is printed or stored, so the host, user, key and paths with the home directory never reach the terminal log, the repo or a ticket.

## Tests that need git (planned)

T-1105 wrote up the options below; none is built yet. The tar carries files, not history, and leaves out `.git`. These tests call git and need a real or at least shallow repository:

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

- Whether `build` output is worth fetching back (probably not).
