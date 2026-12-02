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
