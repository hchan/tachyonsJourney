# GPU lane proof (T-0610)

Goal: two clean consecutive pairs of `qa smoke --remote` and `qa play --remote` on the shared GPU PC (`<gpu-host-alias>`).

Date: 2026-12-01 (local evening, before 22:00).

## Result: failed, stopped after the first run

| Run     | Command                                                   | browserHost              | webglRenderer | pageReadyMs | Duration | Result         |
| ------- | --------------------------------------------------------- | ------------------------ | ------------- | ----------- | -------- | -------------- |
| 1 smoke | `qa smoke --remote --out ~/.scratch/qa-runs/proof1-smoke` | none (no report written) | none          | none        | none     | failed, exit 2 |
| 1 play  | not run                                                   | -                        | -             | -           | -        | stopped        |
| 2 smoke | not run                                                   | -                        | -             | -           | -        | stopped        |
| 2 play  | not run                                                   | -                        | -             | -           | -        | stopped        |

The build step finished. The tool then printed `The browser page did not answer a probe.` and exited with code 2 before writing any report, so no `browserHost`, `webglRenderer` or `pageReadyMs` exists. There was no busy or lock message from the guards. The run was not retried, in line with the ticket: a failure is recorded and the run stops.

The acceptance item for four clean reports is not met. A follow-up is needed to find out why the remote browser page did not answer the probe.

## Attempt 2 (T-0692)

Date: 2026-12-01, runs started 19:32 to 19:34 local. Master was at `4ebd7ed`, which has T-0734 (Chrome `--use-angle=gl-egl --ozone-platform=headless`) and T-0691 (`report.json` written when a run fails). No `PC_BUSY` or lock wait happened.

### Result: failed, stopped after the second run

| Run     | Command                                                     | browserHost | webglRenderer                                                       | pageReadyMs | Duration   | Result                                          |
| ------- | ----------------------------------------------------------- | ----------- | ------------------------------------------------------------------- | ----------- | ---------- | ----------------------------------------------- |
| 1 smoke | `qa smoke --remote --out ~/.scratch/qa-runs/proof2-1-smoke` | pc          | ANGLE (Microsoft Corporation, D3D12 (NVIDIA GeForce RTX 4060), ...) | 17          | about 26 s | ok, exit 0, suite smoke ok, no `fallbackReason` |
| 1 play  | `qa play --remote --out ~/.scratch/qa-runs/proof2-1-play`   | none        | none                                                                | none        | about 78 s | failed, exit 2, `CHROME_FAILED`                 |
| 2 smoke | not run                                                     | -           | -                                                                   | -           | -          | stopped                                         |
| 2 play  | not run                                                     | -           | -                                                                   | -           | -          | stopped                                         |

The smoke run passed on the GPU PC with the RTX 4060 and no `fallbackReason`. The play run then failed at stage `renderer` with `errorCode: CHROME_FAILED` and the message `The browser page did not answer a probe. Last try: timeout.` Its `report.json` (written thanks to T-0691) has `ok: false`, `mode: remote` and no results. It was not retried or debugged, in line with the ticket.

The acceptance item for four clean reports is not met. The first failure is recorded above. Smoke now works on the remote lane; the play launch (same Chrome flags, run straight after smoke) did not answer a probe, so a follow-up should find out why a second remote Chrome start fails.
