// Classifies changed paths as risky (full gate) or not (cheap check).
// Usage: node tools/ci/risk.ts <base> <head>   or   ... --stdin (one path per line)
// Prints "full" or "cheap" and exits 0; exit 2 on a usage or git error.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

export const RISKY: RegExp[] = [
  /^package\.json$/,
  /^pnpm-lock\.yaml$/,
  /^tsconfig[^/]*$/,
  /^vite[^/]*$/,
  /^vitest[^/]*$/,
  /^eslint[^/]*$/,
  /^\.dependency-cruiser[^/]*$/,
  /^src\/core\/save(\/|\.)/,
  /^src\/story\/types(\/|\.)/,
  /^src\/story\/chapters\/index\.ts$/,
  /^src\/core\/contracts(\/|\.)/,
  /^src\/game\/Director\.ts$/,
  /^public\/assets\/LICENSES\.md$/,
  /^CLAUDE\.md$/,
  /^tickets\/README\.md$/,
  /^index\.html$/,
  /^src\/main\.ts$/,
  /^tools\/ci\//,
  /^\.githooks\//,
  /^\.github\//,
  /^\.claude\//,
];

export function isRisky(path: string): boolean {
  return RISKY.some((re) => re.test(path));
}

function main(): number {
  const args = process.argv.slice(2);
  let paths: string[];
  if (args[0] === '--stdin') {
    paths = readFileSync(0, 'utf8').split('\n');
  } else if (args.length === 2) {
    const r = spawnSync('git', ['diff', '--name-only', `${args[0]}...${args[1]}`], {
      encoding: 'utf8',
    });
    if (r.status !== 0) {
      console.error(r.stderr);
      return 2;
    }
    paths = r.stdout.split('\n');
  } else {
    console.error('usage: risk.ts <base> <head> | --stdin');
    return 2;
  }
  const risky = paths.map((p) => p.trim()).filter((p) => p && isRisky(p));
  for (const p of risky) console.error(`risky: ${p}`);
  console.log(risky.length > 0 ? 'full' : 'cheap');
  return 0;
}

if (import.meta.main) process.exit(main());
