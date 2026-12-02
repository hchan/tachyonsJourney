// Chooses where the QA browser runs: the GPU PC when it can, else the laptop.
// Everything that touches ssh, Chrome or the build is injected; tests use fakes only.
// No host, alias or user is named or printed here.
import { GpuError } from '../gpu/errors.ts';
import type { GpuConfig } from '../gpu/config.ts';
import { safeMessage } from '../gpu/redact.ts';
import { PageUnresponsiveError } from './cdp.ts';
import type { ChromeHandle } from './chrome.ts';
import { RemoteChromeError, type RemoteChromeHandle } from './remote-chrome.ts';

export type BrowserMode = 'auto' | 'local' | 'remote';
export type BrowserHost = 'pc' | 'local';

export interface Browser {
  chrome: ChromeHandle;
  pageUrl: string;
  browserHost: BrowserHost;
  fallbackReason?: string;
  /** Why the PC refused, e.g. `PC busy: gpu 85% > 30%`; only with some fallback reasons. */
  fallbackDetail?: string;
  webglRenderer?: string;
  /** PC only: true once the remote sessions have exited. Absent means never dropped. */
  isDropped?: () => boolean;
}

/** Options the caller passes to the remote launch. */
export interface RemoteLaunchOpts {
  /** Seconds to wait for the PC lock; absent means the launcher default. */
  lockWaitS?: number;
}

/** Auto mode waits briefly for a busy PC, so it falls back within about 2 minutes. */
export const AUTO_LOCK_WAIT_S = 60;

/** A remote handle may report that its sessions exited (optional until remote-chrome adds it). */
type MaybeDropAware = { isDropped?: () => boolean };

export interface LocalLaunch {
  chrome: ChromeHandle;
  pageUrl: string;
}

export interface AcquireDeps {
  mode: BrowserMode;
  /** Throws GpuError when there is no usable config. */
  loadConfig: () => GpuConfig;
  /** Builds the production bundle the PC will serve. Throws on failure. */
  build: () => void | Promise<void>;
  launchRemote: (cfg: GpuConfig, opts?: RemoteLaunchOpts) => Promise<RemoteChromeHandle>;
  /** Starts the local preview server and Chrome. */
  launchLocal: () => Promise<LocalLaunch>;
  /** UNMASKED_RENDERER_WEBGL of the browser listening on this CDP port. */
  readRenderer: (port: number) => Promise<string>;
  /** Progress lines; never carries host details. */
  log?: (line: string) => void;
  /** Told which stage is starting (`build`, `acquire`, `renderer`), for the failure report. */
  onStage?: (stage: string) => void;
}

export const SOFTWARE_RENDERER = /SwiftShader|llvmpipe|Basic Render|WARP/i;

/** `--local` and `--remote` are exclusive; neither means auto. */
export function parseMode(argv: readonly string[]): { mode: BrowserMode } | { error: string } {
  const local = argv.includes('--local');
  const remote = argv.includes('--remote');
  if (local && remote) return { error: '--local and --remote cannot be used together' };
  return { mode: local ? 'local' : remote ? 'remote' : 'auto' };
}

export const MODE_USAGE = '[--local | --remote]';

async function tryRenderer(deps: AcquireDeps, port: number): Promise<string | undefined> {
  try {
    return await deps.readRenderer(port);
  } catch {
    return undefined;
  }
}

async function local(deps: AcquireDeps, reason?: string, detail?: string): Promise<Browser> {
  const l = await deps.launchLocal();
  const b: Browser = { chrome: l.chrome, pageUrl: l.pageUrl, browserHost: 'local' };
  if (reason !== undefined) b.fallbackReason = reason;
  if (detail !== undefined) b.fallbackDetail = detail;
  try {
    const r = await tryRenderer(deps, l.chrome.port);
    if (r !== undefined) b.webglRenderer = r;
  } catch (e) {
    await l.chrome.close();
    throw e;
  }
  return b;
}

/** Why a remote attempt failed, as one short code. */
function reasonOf(e: unknown): string {
  if (e instanceof RemoteChromeError) return e.code;
  if (e instanceof GpuError) return e.code;
  return 'CHROME_FAILED';
}

export const UNRESPONSIVE_REASON = 'PAGE_UNRESPONSIVE';
export const UNRESPONSIVE_LINE = 'remote browser unresponsive; falling back to local';

/** Builds, then starts the browser on the PC or the laptop according to the mode. */
export async function acquireBrowser(deps: AcquireDeps): Promise<Browser> {
  deps.onStage?.('build');
  await deps.build();
  deps.onStage?.('acquire');
  if (deps.mode === 'local') return local(deps);

  let cfg: GpuConfig;
  try {
    cfg = deps.loadConfig();
  } catch (e) {
    if (deps.mode === 'remote') throw e;
    // No config at all is the normal laptop-only setup: no reason to report.
    if (e instanceof GpuError && e.code === 'NOT_SET_UP') return local(deps);
    return local(deps, reasonOf(e));
  }

  let handle: RemoteChromeHandle;
  try {
    handle =
      deps.mode === 'auto'
        ? await deps.launchRemote(cfg, { lockWaitS: AUTO_LOCK_WAIT_S })
        : await deps.launchRemote(cfg);
  } catch (e) {
    if (deps.mode === 'remote') throw e;
    return local(
      deps,
      reasonOf(e),
      e instanceof RemoteChromeError && e.detail !== undefined ? e.message : undefined,
    );
  }

  let renderer: string;
  deps.onStage?.('renderer');
  try {
    renderer = await deps.readRenderer(handle.port);
  } catch (e) {
    await handle.close();
    if (e instanceof PageUnresponsiveError && deps.mode === 'remote')
      throw new RemoteChromeError('CHROME_FAILED', safeMessage(e));
    if (e instanceof PageUnresponsiveError) {
      deps.log?.(UNRESPONSIVE_LINE);
      return local(deps, UNRESPONSIVE_REASON);
    }
    if (deps.mode === 'remote') throw new RemoteChromeError('CHROME_FAILED', safeMessage(e));
    return local(deps, 'CHROME_FAILED');
  }
  if (SOFTWARE_RENDERER.test(renderer)) {
    await handle.close();
    if (deps.mode === 'remote')
      throw new RemoteChromeError('CHROME_FAILED', 'The GPU PC browser uses a software renderer.');
    return local(deps, 'SOFTWARE_RENDERER');
  }
  if (!/NVIDIA/i.test(renderer)) {
    await handle.close();
    const reason = `wrong GPU: ${renderer}`;
    if (deps.mode === 'remote') throw new RemoteChromeError('CHROME_FAILED', reason);
    return local(deps, reason);
  }
  const pc: Browser = {
    chrome: handle,
    pageUrl: handle.pageUrl,
    browserHost: 'pc',
    webglRenderer: renderer,
  };
  const dropped = (handle as MaybeDropAware).isDropped;
  if (typeof dropped === 'function') pc.isDropped = () => dropped.call(handle);
  return pc;
}

/**
 * Runs the suites. Only when the PC handle reports its sessions exited (not on any CDP-looking
 * error, which could be a real game hang), closes it and reruns the whole list once on the
 * laptop with reason DROPPED, or PAGE_UNRESPONSIVE when the page never answered a probe.
 * `rerun: false` (--update) never reruns: baselines must not come from the laptop renderer.
 * `mode: 'remote'` never reruns either: `--remote` fails loudly rather than pass on the laptop. `onBrowser` is told about each browser so the caller can close it.
 */
export async function runWithDropFallback<T>(
  first: Browser,
  deps: Pick<AcquireDeps, 'launchLocal' | 'readRenderer' | 'log'>,
  runAll: (b: Browser) => Promise<T>,
  onBrowser: (b: Browser) => void = () => {},
  opts: { rerun?: boolean; mode?: BrowserMode } = {},
): Promise<{ value: T; browser: Browser }> {
  onBrowser(first);
  let reason: string;
  try {
    return { value: await runAll(first), browser: first };
  } catch (e) {
    if (opts.rerun === false || opts.mode === 'remote' || first.browserHost !== 'pc') throw e;
    if (e instanceof PageUnresponsiveError) reason = UNRESPONSIVE_REASON;
    else if (first.isDropped?.() === true) reason = 'DROPPED';
    else throw e;
  }
  deps.log?.(
    reason === UNRESPONSIVE_REASON
      ? UNRESPONSIVE_LINE
      : 'browser: the PC connection dropped; rerunning on the laptop',
  );
  // Closing the PC handle releases the GPU-lane lock and ends the tunnel and remote Chrome.
  await first.chrome.close();
  const l = await deps.launchLocal();
  const b: Browser = {
    chrome: l.chrome,
    pageUrl: l.pageUrl,
    browserHost: 'local',
    fallbackReason: reason,
  };
  onBrowser(b);
  const r = await tryRenderer(deps as AcquireDeps, l.chrome.port);
  if (r !== undefined) b.webglRenderer = r;
  return { value: await runAll(b), browser: b };
}

export function browserLine(b: Browser): string {
  return b.browserHost === 'pc'
    ? 'browser: pc'
    : `browser: local${
        b.fallbackReason
          ? ` (fallback: ${b.fallbackReason}${b.fallbackDetail ? `, ${b.fallbackDetail}` : ''})`
          : ''
      }`;
}

export function buildReport<R>(
  url: string,
  results: R[],
  b: Browser,
  pageReadyMs?: number,
): Record<string, unknown> {
  return {
    url,
    ...(pageReadyMs !== undefined ? { pageReadyMs } : {}),
    browserHost: b.browserHost,
    ...(b.browserHost === 'local' && b.fallbackReason === UNRESPONSIVE_REASON
      ? { browser: 'local (fallback)' }
      : {}),
    ...(b.fallbackReason !== undefined ? { fallbackReason: b.fallbackReason } : {}),
    ...(b.fallbackDetail !== undefined ? { fallbackDetail: b.fallbackDetail } : {}),
    ...(b.webglRenderer !== undefined ? { webglRenderer: b.webglRenderer } : {}),
    results,
  };
}

/** The short code for a failed run: the error's own upper-case code, else by stage. */
export function errorCodeOf(e: unknown, stage: string): string {
  const c = (e as { code?: unknown } | null)?.code;
  if (typeof c === 'string' && /^[A-Z][A-Z0-9_]*$/.test(c)) return c;
  return stage === 'build' ? 'BUILD_FAILED' : 'ERROR';
}

/** report.json for a run that exits 2: `ok: false`, where it stopped, a code and any suite results. Redacted. */
export function buildFailureReport<R>(
  mode: BrowserMode,
  stage: string,
  e: unknown,
  results: R[],
): Record<string, unknown> {
  return {
    ok: false,
    stage,
    errorCode: errorCodeOf(e, stage),
    error: safeMessage(e),
    ...(e instanceof PageUnresponsiveError ? { lastProbe: e.lastKind } : {}),
    mode,
    results,
  };
}

/** Reads the WebGL renderer string over CDP (the default for AcquireDeps.readRenderer). */
export async function cdpReadRenderer(
  port: number,
  connect: (port: number) => Promise<{
    send(m: string, p?: Record<string, unknown>): Promise<Record<string, unknown>>;
    close(): void;
  }>,
): Promise<string> {
  const cdp = await connect(port);
  try {
    const r = (await cdp.send('Runtime.evaluate', {
      returnByValue: true,
      expression: `(() => {
        const gl = document.createElement('canvas').getContext('webgl2') || document.createElement('canvas').getContext('webgl');
        if (!gl) return 'no-webgl';
        const x = gl.getExtension('WEBGL_debug_renderer_info');
        return String(x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      })()`,
    })) as { result?: { value?: unknown } };
    return String(r.result?.value ?? 'unknown');
  } finally {
    cdp.close();
  }
}
