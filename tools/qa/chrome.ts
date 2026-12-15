// Launches our OWN headless Chrome. Never attaches to an existing browser; kills only the PID it spawned.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseDevToolsActivePort } from './cdp.ts';
import { chromeArgs } from './chrome-flags.ts';

/** Repo root, from this file's location, independent of the cwd. */
export const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const MAC = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const WIN = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

/** --chrome flag, then CHROME_PATH, then the OS default. */
export function resolveChromePath(flag: string | undefined, env = process.env): string {
  if (flag) return flag;
  if (env['CHROME_PATH']) return env['CHROME_PATH'];
  if (process.platform === 'darwin') return MAC;
  if (process.platform === 'win32') return WIN;
  return 'google-chrome';
}

export interface ChromeHandle {
  pid: number;
  port: number;
  profile: string;
  /** Sync best-effort kill for process exit handlers. Safe to call twice. */
  cleanup(): void;
  /** Kills only the spawned PID, waits for it to exit, then deletes the profile. Safe to call twice. */
  close(): Promise<void>;
}

export async function launchChrome(opts: {
  chromePath: string;
  outDir: string;
  timeoutMs?: number;
  /** Test seam: replaces child_process.spawn. */
  spawnFn?: typeof spawn;
}): Promise<ChromeHandle> {
  const profile = join(opts.outDir, `profile-${process.pid}`);
  rmSync(profile, { recursive: true, force: true });
  mkdirSync(profile, { recursive: true });
  const child = (opts.spawnFn ?? spawn)(
    opts.chromePath,
    chromeArgs({ profile, gl: 'swiftshader' }),
    { stdio: ['ignore', 'ignore', 'pipe'] },
  );
  let stderr = '';
  child.stderr.on('data', (d: Buffer) => (stderr += d.toString()));
  let done = false;
  let spawnError = null as Error | null;
  child.on('error', (e: Error) => {
    spawnError = e;
  });
  const exited = new Promise<void>((res) => {
    child.once('exit', () => res());
    // A spawn failure leaves no pid; a failed kill() error must not cancel the SIGKILL fallback.
    child.once('error', () => {
      if (child.pid === undefined) res();
    });
  });
  const removeProfile = (): void => {
    try {
      rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch {
      /* best effort */
    }
  };
  const cleanup = (): void => {
    if (done) return;
    done = true;
    process.removeListener('exit', cleanup);
    try {
      if (child.exitCode === null && !child.signalCode) child.kill('SIGTERM');
    } catch {
      /* already gone */
    }
    try {
      writeFileSync(join(opts.outDir, 'chrome-stderr.log'), stderr);
    } catch {
      /* out dir may be gone */
    }
    removeProfile();
  };
  const close = async (): Promise<void> => {
    if (child.exitCode === null && !child.signalCode) {
      try {
        child.kill('SIGTERM');
      } catch {
        /* already gone */
      }
      const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
      await exited;
      clearTimeout(timer);
    }
    cleanup();
    removeProfile();
  };
  process.once('exit', cleanup);
  const portFile = join(profile, 'DevToolsActivePort');
  const deadline = Date.now() + (opts.timeoutMs ?? 30_000);
  while (Date.now() < deadline) {
    if (spawnError || child.exitCode !== null || child.signalCode) break;
    if (existsSync(portFile)) {
      const port = parseDevToolsActivePort(readFileSync(portFile, 'utf8'));
      if (port !== null) return { pid: child.pid ?? 0, port, profile, cleanup, close };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  const died = child.exitCode !== null || child.signalCode;
  const how = child.signalCode ?? `exit code ${child.exitCode}`;
  cleanup();
  if (spawnError)
    throw new Error(
      `Could not start Chrome at "${opts.chromePath}": ${spawnError.message} (use --chrome or CHROME_PATH)`,
    );
  if (died)
    throw new Error(
      `Chrome exited before it wrote DevToolsActivePort (${how}): ${stderr.slice(-300)}`,
    );
  throw new Error('Chrome did not write DevToolsActivePort');
}
