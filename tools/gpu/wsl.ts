// One-line WSL command builder and output decoder. The remote shell may be cmd, PowerShell or
// bash, so the script is base64-encoded: the line holds only [A-Za-z0-9+/=] plus fixed words.
// The `wsl -d <distro> --cd ~ --` shape is ported from tamingTheElements@2ff2ca5e7 (sshArgs in
// tools/ci/pc-remote.ts). The UTF-16 decoder is fresh code: the sibling has no equivalent.
import type { GpuConfig } from './config.ts';
import { GpuError } from './errors.ts';

export const MAX_LINE = 7000;
const DISTRO_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function shQuote(s: string): string {
  return `'${s.replace(/'/g, `'\\''`)}'`;
}

/** The ONE line to send after the ssh alias. Throws when argv is empty or the line is over 7000 chars. */
export function buildWslCommand(argv: readonly string[], cfg: Pick<GpuConfig, 'distro'>): string {
  if (argv.length === 0) throw new GpuError('BAD_CONFIG', 'empty command');
  if (!DISTRO_RE.test(cfg.distro))
    throw new GpuError('BAD_CONFIG', 'GPU config "distro" has bad characters');
  const script = argv.map(shQuote).join(' ');
  // bash <(...) keeps stdin free for the script (put() and exec stdin), unlike `| bash`, and has
  // no `$`, which PowerShell on the Windows side would expand before bash sees it.
  const b64 = Buffer.from(script, 'utf8').toString('base64');
  const line = `wsl -d ${cfg.distro} --cd ~ -- bash -c "bash <(echo ${b64} | base64 -d)"`;
  if (line.length > MAX_LINE)
    throw new GpuError('BAD_CONFIG', `command line is over ${MAX_LINE} characters`);
  return line;
}

/** Decode wsl.exe output: UTF-16LE/BE with a BOM, UTF-16LE without one (NUL in odd bytes), else UTF-8. */
export function decodeWslOutput(buf: Uint8Array): string {
  const b = Buffer.from(buf);
  if (b.length >= 2 && b[0] === 0xff && b[1] === 0xfe) return b.subarray(2).toString('utf16le');
  if (b.length >= 2 && b[0] === 0xfe && b[1] === 0xff) {
    const sw = Buffer.from(b.subarray(2));
    if (sw.length % 2 === 0) return sw.swap16().toString('utf16le');
  }
  if (b.length >= 2 && b.length % 2 === 0) {
    let odd = 0;
    for (let i = 1; i < b.length; i += 2) if (b[i] === 0) odd++;
    if (odd * 2 >= b.length / 2 && odd > 0) return b.toString('utf16le');
  }
  const s = b.toString('utf8');
  return s.charCodeAt(0) === 0xfeff ? s.slice(1) : s;
}
