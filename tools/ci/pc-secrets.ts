// Keeps the art PC's host, IP, user, key and tokens out of the repo (T-0115, docs/art/GPU-ART.md s6).
// Scans every tracked and untracked-but-not-ignored text file (skips binaries and legacy/). Prints `file:line rule`, never the match.
// Usage: node tools/ci/pc-secrets.ts [repoRoot]
// Exit 0 clean, 1 hits, 2 git error.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] ?? join(import.meta.dirname, '..', '..');

const list = (args: string[]) => {
  const r = spawnSync('git', ['-C', root, ...args, '-z'], { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
  if (r.error || r.status !== 0) {
    console.error('pc-secrets: git ls-files failed');
    process.exit(2);
  }
  return r.stdout.toString('utf8').split('\0');
};
// Tracked files, plus new untracked files that are not gitignored (a gate run before `git add` must see them).
const files = [...new Set([...list(['ls-files']), ...list(['ls-files', '--others', '--exclude-standard'])])].filter(
  (f) => f !== '' && !f.startsWith('legacy/'),
);

// IPv4 bounded so that longer dotted numbers (version strings) do not match.
const octet = '(?:25[0-5]|2[0-4]\\d|1?\\d?\\d)';
const tail = `\\.${octet}\\.${octet}`;
const bound = '(?<![\\d.])';
const after = '(?!\\d|\\.\\d)';
const privateIp = `${bound}(?:10\\.${octet}${tail}|172\\.(?:1[6-9]|2\\d|3[01])${tail}|192\\.168${tail})${after}`;
// 100.64/10 (CGNAT, also used by mesh VPNs).
const cgnatIp = `${bound}100\\.(?:6[4-9]|[7-9]\\d|1[01]\\d|12[0-7])${tail}${after}`;
const anyIp = `${octet}\\.${octet}${tail}`;

// Placeholders, plus single-character stand-ins such as `x` (not a plausible real account name).
const placeholder = /^(?:<name>|<user>|USERNAME|.)$/i;
// A real name: no template, glob or placeholder characters.
const nameChars = '[^\\\\/\\s<>"\'`$*{}()|]+';
// A hostname label run, ending at a suffix; the lookbehind stops globs (`*.local`) and templates (`<host>.lan`).
const hostWith = (suffix: string) =>
  `(?<![\\w.*<>{}$-])[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\\.${suffix}(?![\\w-]|\\.\\w|\\()`;

interface PathRule {
  name: string;
  re: RegExp;
  group?: number;
}
const rules: PathRule[] = [
  { name: 'private-ipv4', re: new RegExp(privateIp) },
  { name: 'cgnat-ipv4', re: new RegExp(cgnatIp) },
  { name: 'mesh-vpn-host', re: new RegExp(hostWith('ts\\.net'), 'i') },
  { name: 'local-hostname', re: new RegExp(hostWith('(?:local|lan)'), 'i') },
  // ssh config: a concrete Host or HostName value (not `*`, a template or a placeholder).
  { name: 'ssh-host-line', re: new RegExp(`^\\s*Host(?:Name)?[ \\t=]+(${nameChars})`), group: 1 },
  { name: 'user-at-ipv4', re: new RegExp(`[\\w.-]+@${bound}${anyIp}${after}`) },
  { name: 'hf-token', re: /\bhf_[A-Za-z0-9]{30,}/ },
  { name: 'private-key', re: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/ },
  { name: 'windows-user-path', re: new RegExp(`[A-Za-z]:\\\\{1,2}Users\\\\{1,2}(${nameChars})\\\\`, 'i'), group: 1 },
  { name: 'wsl-user-path', re: new RegExp(`/mnt/[a-z]/Users/(${nameChars})/`, 'i'), group: 1 },
];

const envRules = ['TJ_GPU_HOST', 'TJ_GPU_DISTRO']
  .map((v) => ({ name: `env-${v}`, value: process.env[v] ?? '' }))
  .filter((r) => r.value.length >= 4);

const hits: string[] = [];
for (const f of files) {
  let buf: Buffer;
  try {
    buf = readFileSync(join(root, f));
  } catch {
    continue; // tracked but deleted in the working tree
  }
  if (buf.includes(0)) continue; // binary
  const lines = buf.toString('utf8').split('\n');
  lines.forEach((line, i) => {
    const found = new Set<string>();
    for (const r of rules) {
      const flags = r.re.flags.includes('g') ? r.re.flags : `${r.re.flags}g`;
      for (const m of line.matchAll(new RegExp(r.re.source, flags))) {
        if (r.group !== undefined && placeholder.test(m[r.group] ?? '')) continue;
        found.add(r.name);
      }
    }
    for (const e of envRules) if (line.includes(e.value)) found.add(e.name);
    for (const name of found) hits.push(`${f}:${i + 1} ${name}`);
  });
}

if (hits.length > 0) {
  console.error(hits.join('\n'));
  console.error(`pc-secrets: ${hits.length} hit(s)`);
  process.exit(1);
}
console.log('pc-secrets: clean');
