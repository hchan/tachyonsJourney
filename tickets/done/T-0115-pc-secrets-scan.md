---
id: T-0115
title: Test-time scan that keeps PC host, IP, user, key and tokens out of the repo
kind: ci
status: done
chapter: none
parent: T-0043
size: S
model: sonnet
depends: []
files: [tools/ci/pc-secrets.ts, tools/ci/pc-secrets.test.ts]
---
## Goal
Scan every tracked text file (`git ls-files`, skip binaries and `legacy/`) for:
- private IPv4 addresses (10/8, 172.16/12, 192.168/16) and `name@<IPv4>`;
- Hugging Face tokens (`hf_` followed by 30 or more letters and digits);
- private key blocks (`BEGIN ... PRIVATE KEY`);
- Windows or WSL user home paths with a real name (`C:\Users\<name>\`, `/mnt/c/Users/<name>/`, excluding the placeholders `<name>`, `<user>`, `USERNAME`);
- the actual values of `TJ_GPU_HOST` and `TJ_GPU_DISTRO` when those env vars are set (the connection config in `docs/art/GPU-TRANSPORT.md`; the real host, user and key live only in the owner's `~/.ssh/config`).

Print only `file:line rule-name`, never the matched text. Exit 0 clean, 1 hits, 2 git error. See `docs/art/GPU-ART.md` section 6.

## Acceptance
- [ ] `tools/ci/pc-secrets.test.ts` covers each rule with fixtures built at runtime by string concatenation (so the test file itself never contains a match), checks that output never contains the matched text, and checks the env-value rule with a fake value.
- [ ] One test runs the scan over the real repo and expects exit 0.
- [ ] The tests fail with the script removed.

## Notes / DO NOT
- If the real-repo scan finds an existing false positive, narrow the rule; do not add a file allow-list for real hits. Report any real hit to the main session instead of editing the file.
- No `package.json` change.
