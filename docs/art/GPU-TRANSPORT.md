# GPU transport (direct, over ssh)

Scope: the code in `tools/gpu/` that sends one job to the owner's GPU PC and brings the results back. Source: `tools/gpu/*.ts` as of T-0160 to T-0163. This page describes what exists.
Anything else is marked `(planned)`.
The art pipeline that uses it is in [GPU-ART.md](GPU-ART.md).

No real host, IP, user name, key path or token appears in this repo, in this page, in a job spec or in any output. Examples use placeholders such as `<gpu-host-alias>`.

## 1. What it is

A small Node CLI and library. It talks to the PC with the system `ssh` command and runs everything inside a WSL distro on that PC. It has no runtime dependencies and makes no network call except that ssh connection.

| File                          | Role                                                                               |
| ----------------------------- | ---------------------------------------------------------------------------------- |
| `tools/gpu/config.ts`         | Loads the config (section 2)                                                       |
| `tools/gpu/errors.ts`         | `GpuError` and its exit codes                                                      |
| `tools/gpu/transport.ts`      | `Transport` contract (`exec`, `put`, `get`), `TransportError`, exit classification |
| `tools/gpu/transport-ssh.ts`  | `SshTransport`: builds the ssh argv and runs it                                    |
| `tools/gpu/transport-mock.ts` | `MockTransport` for tests: fake files, timeouts, ssh exit 255; never connects      |
| `tools/gpu/wsl.ts`            | One-line WSL command builder and UTF-16 output decoder                             |
| `tools/gpu/job.ts`            | `JobSpec`, validation, deny-list, job id                                           |
| `tools/gpu/preflight.ts`      | The six readiness checks                                                           |
| `tools/gpu/runner.ts`         | Push, start, wait, pull; the local queue and `drain`                               |
| `tools/gpu/redact.ts`         | Output redaction                                                                   |
| `tools/gpu/cli.ts`            | The `preflight`, `run` and `drain` verbs                                           |

## 2. Config

The config has exactly three values:

| Key      | Env variable    | Meaning                                                                                                            |
| -------- | --------------- | ------------------------------------------------------------------------------------------------------------------ |
| `alias`  | `TJ_GPU_HOST`   | An ssh host alias (a name from the owner's `~/.ssh/config`), for example `<gpu-host-alias>`. Never a real address. |
| `distro` | `TJ_GPU_DISTRO` | The WSL distro name, for example `<wsl-distro>`                                                                    |
| `mode`   | `TJ_GPU_MODE`   | `direct` or `queued` (section 5)                                                                                   |

The real host name, user and key live only in the owner's `~/.ssh/config`. ssh is run with `BatchMode=yes` and `IdentitiesOnly=yes`, so it never prompts and uses only the key that config names.

### Precedence

Each key is read from its env variable first. Only when at least one key is missing from the environment is a file read, and the file fills the missing keys. The file is chosen like this:

1. If `TJ_GPU_CONFIG` is set, that file. It REPLACES the default file; the two are never merged. A relative path is taken from the working directory. If it does not exist, the load fails with exit 99.
2. Otherwise the `local.json` file in `tools/gpu` in the main checkout. Worktrees find it through `git rev-parse --git-common-dir`, so every worktree shares one file. If it does not exist, the missing keys are reported with exit 97.

The file is a JSON object with the keys `alias`, `distro` and `mode`, all strings:

```json
{ "alias": "<gpu-host-alias>", "distro": "<wsl-distro>", "mode": "direct" }
```

The `local.json` file in `tools/gpu` is gitignored. This is the owner's decision: the config lives in the repo, untracked, not in a folder outside it.

### Safety checks on the file

- A file inside the repo must have mode 600 (no group or other bits), must not be tracked by git, and must be gitignored. Otherwise exit 98.
- A file named by `TJ_GPU_CONFIG` that is outside the repo is the owner's choice: only the mode-600 rule is enforced there.
- A file that is not a JSON object, or a `mode` that is not `direct` or `queued`, is exit 99.
- Error messages name the key, never its value. JSON parser output is never echoed, because it can quote file content.

## 3. CLI

Run with Node (the repo runs `.ts` files directly):

```
node tools/gpu/cli.ts preflight
node tools/gpu/cli.ts run <spec.json>
node tools/gpu/cli.ts drain
```

There are no `package.json` script aliases for these verbs yet `(planned)`. Any other verb, or `run` without a file, prints the usage line and exits 99.

- `preflight` prints one `ok` or `FAIL` line per check (section 6).
- `run <spec.json>` reads a job spec (section 4), runs a preflight, then pushes, runs and pulls the job (section 5). The spec path is resolved from the working directory. Output ends with `<job-id>: <message>`.
- `drain` runs every job waiting in the local queue (section 5) and ends with `drain: ran N, expired N, left N`.

### Exit codes

| Code | Meaning                                                                                                   | Where it comes from   |
| ---- | --------------------------------------------------------------------------------------------------------- | --------------------- |
| 0    | Done, all checks passed, or the job was queued because the PC is unreachable                              | all verbs             |
| 2    | A preflight check failed, the job exited non-zero, a sha256 check failed, or the GPU lane refused the job | preflight, run, drain |
| 94   | The PC is unreachable (ssh gave up with 255)                                                              | preflight, run, drain |
| 97   | Not set up: a config key is missing                                                                       | config                |
| 98   | Unsafe config file (loose mode, tracked, or not gitignored)                                               | config                |
| 99   | Bad config, bad usage, bad job spec, or any unexpected error                                              | config, cli, job      |
| 124  | Timeout (an ssh call or a job phase ran too long)                                                         | transport, runner     |

A queued job returns 0 on purpose: nothing failed, the work is parked. Check the output line (`job queued`) to tell it from a finished job.

## 4. Job spec

A job spec is JSON with four fields:

| Field     | Type                                   | Rule                                                                                                                                                                                                                                                                                                 |
| --------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `stage`   | string                                 | Lowercase letters and digits, starts with a letter, at most 24 characters (for example `concept`)                                                                                                                                                                                                    |
| `command` | list of strings                        | An argv, run without a shell. No shell characters. The program must not be on the deny-list. Arguments that are not flags must be relative paths without `..`.                                                                                                                                       |
| `inputs`  | list of `{ path, content, encoding? }` | Files uploaded before the run. `path` is relative and stays inside the input directory. `encoding` is absent (UTF-8 text) or `base64` (`content` is base64 of the raw bytes, for a PNG or GLB; it must round-trip or the spec is rejected). The id includes `encoding`. Optional, defaults to empty. |
| `outputs` | list of relative paths                 | Files to pull back. At least one.                                                                                                                                                                                                                                                                    |

The deny-list covers shells (`sh`, `bash`, `zsh`, `dash`, `fish`), `eval`, `exec`, `env`, privilege tools (`sudo`, `su`, `doas`), destructive tools (`rm`, `rmdir`, `mv`, `dd`, `mkfs`, `chmod`, `chown`), process and power control (`kill`, `pkill`, `killall`, `shutdown`, `reboot`, `halt`, `poweroff`), `mount`, `umount`, network tools (`curl`, `wget`, `nc`, `ncat`, `ssh`, `scp`, `sftp`, `rsync`, `ftp`) and `git`. `job.ts` is the source of truth.

The job id is the stage plus the first 12 hex characters of the sha256 of the canonical spec, for example `concept-0123456789ab`. The same spec always has the same id, so a rerun resumes instead of starting again. A spec holds only relative paths and inline text, so it is safe to park in the local queue. A spec never carries a secret.

## 5. Modes, runner and queue

State for each job lives on the Mac in `~/.scratch/tj-art/<job-id>/state.json` (the flags `pushed`, `started`, `exited`, `pulled`), written atomically after each phase. Pulled files land in `~/.scratch/tj-art/<job-id>/out/`. This folder is scratch and is never committed.

A run goes through these phases; each one is skipped if `state.json` says it is done, so a crash resumes at the right place:

1. push: upload each input to `tj-art/<job-id>/in/` under the WSL home. Limit 5 minutes.
2. start: first `command -v pueue` on the PC. With pueue, add the command to the PC's `gpu` group in `pueue` (the lane that runs one job at a time; the run logs `lane: pueue`). Without pueue, run the same command attached: one foreground `exec` over the ssh session (`flock ... 2>&1 | tee tj-art/<job-id>/run.log`) with a timeout of the run limit plus `LANE_MAX_HOLD_S`; the run logs `lane: attached (no pueue)`. A detached `nohup setsid` start was tried first and died when the Windows ssh session closed, so the attached lane needs the laptop to stay awake and connected for the whole job. If the attached exec fails (exit 255, a timeout or a lost connection) and there is no `exit` file, the run fails with that reason and the job is never retried automatically. Either way the command runs under two `flock -o` locks, taken in this order: a per-job lock (`tj-art/<job-id>/lock`, so two copies of one job cannot overlap), then the shared GPU-lane lock `$HOME/.tj-gpu-lane.lock` (so an art job and a QA browser never use the GPU at once; section 9). `-o` closes the lock descriptor for the child, so only the flock process holds it. The wait for the lane has no timeout of its own. Instead the job's deadline (step 3) is the 2-hour run limit plus the longest a QA session may hold the lane (30 minutes, `LANE_MAX_HOLD_S`), so waiting behind QA never makes a healthy job time out. The command writes its exit code to `tj-art/<job-id>/exit`. If the `pueue add` call (or the attached exec, with no `exit` file) exits non-zero, the run stops with exit 2 (`the GPU lane refused the job`).
3. wait: poll the exit file every 5 seconds with a Node timer. Limit 2 hours plus 30 minutes for the lane wait; on expiry exit 124.
4. pull: for each output, take the remote sha256, download, and compare. Up to 3 tries per file; a mismatch after that is exit 2 (`output failed its sha256 check`). A job that exited non-zero is exit 2 and nothing is pulled.

Modes:

- `direct`: the preflight `lock` check fails (exit 2) if another GPU job holds the lock file.
- `queued`: the lock file is expected, so that check passes. Use it when the PC's own job queue owns the lock.

The local queue: when the preflight finds the PC unreachable (94), `run` writes the spec to `~/.scratch/tj-art/queue/<job-id>.json` with a `queuedAt` time, prints `the GPU PC is unreachable; job queued` and exits 0. `drain` later submits each queued job in name order:

- A done job is removed from the queue.
- An entry older than 7 days, or one that no longer parses, is deleted and counted as expired.
- If the PC is unreachable again, `drain` stops, leaves the rest queued and exits 94.
- Any other failure leaves the job queued and sets the exit code to that failure.
- Draining twice repeats no work, because the job id and `state.json` match.

## 6. Preflight

The preflight first runs `true` on the PC. If that fails, it stops with exit 94. Otherwise it runs these checks and exits 0 if all pass or 2 if any fails:

| Check       | Passes when                                                          |
| ----------- | -------------------------------------------------------------------- |
| `reachable` | the PC answers                                                       |
| `wsl`       | `uname -s` inside the distro says Linux                              |
| `gpu`       | `nvidia-smi` shows a GPU with at least 6144 MiB free                 |
| `disk`      | at least 40 GB free in the WSL home                                  |
| `python`    | `python3` is version 3.10 or newer                                   |
| `lock`      | no `.tj-gpu.lock` file in direct mode (always passes in queued mode) |

The `.tj-gpu.lock` file checked here belongs to the preflight and is separate from the GPU-lane lock `$HOME/.tj-gpu-lane.lock` that art jobs and QA runs take (sections 5 and 9). Holding one does not hold the other.

Every message is a fixed string. Remote output is never echoed, because it could hold a host, user or path.

## 7. How a command reaches WSL

`SshTransport` passes only the alias and one line to ssh. `wsl.ts` builds that line: it quotes the argv, base64-encodes the script, and wraps it in a `wsl -d <distro> --cd ~ --` call. The remote login shell may be cmd, PowerShell or bash, and the line holds only base64 characters plus fixed words, so none of them can misread it. A line over 7000 characters is refused. The alias and distro are checked against `[A-Za-z0-9][A-Za-z0-9._-]*`. Output that comes back as UTF-16 (a Windows habit) is decoded before use.

ssh exit 255 means ssh itself failed. It is classed as `AUTH` when stderr mentions a refused login, otherwise `UNREACHABLE` (exit 94). A killed call is `TIMEOUT` (124).

## 8. Redaction

All CLI output passes through `redact.ts` before it is printed, because output gets pasted into tickets and commits. It replaces:

- the configured alias and distro (any case) with `<redacted>`
- IPv4 and IPv6 addresses with `<addr>`; a user name before an address with `<user>`; any other user-and-host pair with a fixed placeholder
- private key blocks with `<private-key>`; `Bearer` tokens and GitHub-style tokens with `<token>`; `key=`, `token=`, `secret=` and `password=` values with `<token>`; long hex strings with `<hex>`
- `.ssh` paths with `<ssh-path>`; home paths with `~/`

Raw ssh stderr is never printed. Only the message of a thrown error is kept, and `GpuError` messages already name keys only. Redaction is a second line of defence: the first is that no secret is in the repo at all. `corepack pnpm scan` runs `tools/ci/pc-secrets.ts` over tracked files as part of `corepack pnpm gate`.

## 9. The remote QA browser

`node tools/qa/run.ts <suite>...` can run its Chrome on the PC instead of the laptop (modes and report fields: [TESTING.md](../TESTING.md)). Code: `tools/qa/remote.ts` (choice and fallback), `tools/qa/remote-chrome.ts` (launch), `tools/qa/chrome-flags.ts` (flags), `tools/gpu/tunnel.ts` (ssh session and port forward) and `tools/gpu/pc-lock.ts` (sharing). The remote smoke suite passed on the PC's GPU on 2026-12-01 (13:01 and 13:20); the unit tests use fakes only.

### Path

1. The laptop builds into `<out>/dist` and packs it with `tar` into a tarball in `~/.scratch/`, deleted afterwards.
2. `SshTransport.put` uploads the tarball to `tj-qa/<runId>/dist.tgz` under the WSL home.
3. One long-lived ssh session (`tunnel.ts`) runs a bash script in WSL. The script waits for the guards and the GPU-lane lock (section below), unpacks the build, serves it with `python3 -m http.server` on loopback (port 18080), and starts Linux Chrome headless with `GALLIUM_DRIVER=d3d12` and ANGLE on GL, so WebGL runs on the GPU through the Mesa d3d12 driver. It prints `TJ_CDP <port>` and `TJ_READY`.
4. A second ssh session forwards a free laptop port on loopback to Chrome's DevTools port on the PC. The suites talk CDP through that port and load the page from the PC's loopback server.
5. `qa` reads the WebGL renderer. A software renderer closes the PC browser and falls back (auto) or fails (`--remote`).

The PC holds Chrome and the lane lock until the laptop ends the session, or at most 30 minutes (1800 s) after `TJ_READY`.

### Cleanup on every path

The script's `EXIT` trap runs on normal end, on error, and on `TERM`, `HUP` or `INT` (they exit 143 and trigger the trap). It stops Chrome and the server by process group (TERM, then KILL after 10 s), removes `$HOME/tj-qa/<runId>` and prints `TJ_EXIT <code>`. An outer trap removes the run folder even when the guard or a lock refuses. On the laptop, `qa` closes both ssh sessions on success, failure, a drop, `SIGINT` and `SIGTERM`, and the process exit handler is the backstop. Closing the ssh session ends the script's stdin, which ends the hold.

### Sharing the PC with the other repo

The owner allows art jobs on the PC under the same GPU-lane lock, and never during 23:00 to 07:00 (decided 2026-12-01). Browser QA used to stop at 22:30; the owner removed that cutoff on 2026-12-20, so QA and art share 23:00 to 07:00.

The PC is also used by another repo (tamingTheElements). These rules are in `pc-lock.ts` and are not optional:

- QA takes one lock, `$HOME/.tj-gpu-lane.lock` in the WSL home, with `flock` and a bounded wait (600 s by default). Our art jobs take the same file (`flock -o`, section 5), so a QA browser and an art job never run on the GPU together. A timeout exits 77 (`PC_BUSY`, detail `GPU lane held by another job`).
- QA no longer takes tamingTheElements' `short.lock` and `full.lock`. Its CPU lanes are now protected only by the GPU and memory guards below, not by a lock.
- No runs from 23:00 to 07:00 on the PC's clock (QA too; the 22:30 QA cutoff was removed by the owner on 2026-12-20). That is `QUIET_HOURS` (exit 76) and never waits.
- GPU guard: it waits while GPU utilisation is above 30 % or free VRAM is under 2048 MiB, read with `nvidia-smi --query-gpu=utilization.gpu,memory.used,memory.total --format=csv,noheader,nounits` (`nvidia-smi`, then `/usr/lib/wsl/lib/nvidia-smi`). It also waits while available memory is under 4194304 kB (4 GiB, the floor for every lane). CPU load is no longer a gate: another project's CPU work can keep the PC at a high load with the GPU idle. The load is still printed on the `TJ_BUSY` line as information. If the PC has no `nvidia-smi` (or its output cannot be read), the guard falls back to the old check (one-minute load average at most 20) and the detail says so. A timeout exits 75 (`PC_BUSY`).
- Exit 75 and 77 carry a fixed detail line, never a host: `PC busy: gpu 85% > 30%` or `PC busy: vram free 900 MiB < 2048 MiB` (gpu), `PC busy: load 28 > 20 (no nvidia-smi, load fallback)` (load fallback), `PC busy: memory <kB> kB < 4194304 kB` (memory), `PC busy: GPU lane held by another job` (lane) or `PC busy: GPU PC guard busy` (75 with no reading). The detail reaches the `browser:` line and `report.json` (see [TESTING.md](../TESTING.md)).
- The Chrome profile and the unpacked site live in `$HOME/tj-qa/<runId>`, outside `tte-offload`, whose own cleanup kills processes by profile path.
- Only our own processes are stopped: the script signals the process groups it started, by PID. It never uses `pkill` or a name match.
- The lock descriptor is closed for the children (`9>&-`), so only the script holds the lane lock and it frees the moment it ends.
- Each run id is `qa-<pid>-<time>`, so two runs never share a folder.

### Setup

Create the gitignored `local.json` file in `tools/gpu` as in section 2, with mode 600. The PC needs `google-chrome`, `python3`, `bash`, `flock`, `tar` and a Mesa d3d12 stack in the WSL distro. Without that file (and without the env variables), auto mode runs on the laptop, and `--remote` stops with exit 2 and a "not set up" message. The ssh alias is `<gpu-host-alias>`, the distro `<wsl-distro>`; the real values stay in your `~/.ssh/config` and in `local.json`.

## 10. Not built yet

- `package.json` script aliases for the three verbs `(planned)`.
- Real runs of the stage scripts. `concept`, `cutout`, `mesh`, `cleanup` and `sprites` exist in `tools/gpu/stages/`, with unit tests for their job plumbing. The two Blender scripts (`blender_cleanup.py`, `blender_sprites.py`) have never been run against a real Blender, and no stage has yet run on the PC.
- The job-spec builder for art stages exists: `tools/ci/art-job.ts` (T-0491) takes a stage, inputs, a prompt, seeds and pinned models from an allow-list and writes them into `job.json`. It has not yet driven a real run on the PC.
- Provenance manifests and the budget check exist on the Mac side (`tools/ci/art-provenance.ts`, `tools/ci/glb-budget.ts`; T-0114, T-0165); the transport does not yet attach manifests to a job.
- Any use of a job server run by another project. The transport talks to the PC directly and uses `pueue` on the PC for its lane when it is installed, and an attached `flock` command when it is not.

## 11. Job folder and spec fields (from `runner.ts` and `job.ts`)

- The job folder `tj-art/<id>/` on the PC is the working directory (`cd` into it before the command runs). It holds the pushed inputs, `job.json`, `stages/` and `out/`. The runner also writes `exit` and `lock` there.
- `python: 'art-venv'` makes the runner run `command[0]` (a relative `.py`) with its own fixed `$HOME/tj-art/venv/bin/python -I`. The spec never supplies an interpreter path.
- `env: ['HF_HOME']` is a list of allow-listed names; the runner supplies the fixed value (`$HOME/tj-art/hf`). It is not a free map.
- Pull fetches each path in `outputs`, all relative to the job folder and all under `out/...`. That includes the manifests (`out/<stage>.manifest.json`) and the extra-seed images (`out/concept-1.png`, and so on). Each file is hash-checked before it is kept.
