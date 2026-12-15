// smoke suite: load Title; no pageerror, console.error, off-origin request or HTTP 400+.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Cdp } from '../cdp.ts';
import { sleep } from '../helpers.ts';

/** Problem string for a request URL that leaves the page origin, or null. data:, blob: and about:blank are allowed. */
export function requestProblem(url: string, origin: string): string | null {
  if (url.startsWith('data:') || url.startsWith('blob:') || url === 'about:blank') return null;
  try {
    if (new URL(url).origin === origin) return null;
  } catch {
    // unparsable URL: fall through to the problem
  }
  return `off-origin request: ${url}`;
}

/** Problem string for an HTTP response with status 400 or more, or null. */
export function responseProblem(url: string, status: number): string | null {
  return status >= 400 ? `HTTP ${status}: ${url}` : null;
}

/** Problem string for a console call that is an error, or null. */
export function consoleProblem(
  type: unknown,
  args: { value?: unknown; description?: string }[],
): string | null {
  if (type !== 'error') return null;
  return `console.error: ${args.map((a) => a.value ?? a.description).join(' ')}`;
}

/** Under a non-root base, privacy.html must be served too. A network error becomes a problem, never a throw. */
export async function baseFetchProblem(
  url: string,
  fetchFn: (u: URL) => Promise<{ status: number }> = (u) => fetch(u, { signal: AbortSignal.timeout(5000) }),
): Promise<string | null> {
  const target = new URL('privacy.html', url);
  try {
    const r = await fetchFn(target);
    return r.status === 200 ? null : `--base: HTTP ${r.status}: ${target.href}`;
  } catch (e) {
    return `--base: fetch failed: ${target.href}: ${e instanceof Error ? e.message : String(e)}`;
  }
}

export async function smoke(cdp: Cdp, url: string, out: string): Promise<string[]> {
  const origin = new URL(url).origin;
  const problems: string[] = [];
  const add = (p: string | null): void => {
    if (p) problems.push(p);
  };
  cdp.on('Runtime.exceptionThrown', (p) => {
    const d = p['exceptionDetails'] as { text?: string; exception?: { description?: string } };
    problems.push(`pageerror: ${d.exception?.description ?? d.text ?? '?'}`);
  });
  cdp.on('Runtime.consoleAPICalled', (p) => {
    add(
      consoleProblem(p['type'], (p['args'] as { value?: unknown; description?: string }[]) ?? []),
    );
  });
  cdp.on('Network.requestWillBeSent', (p) => {
    add(requestProblem((p['request'] as { url: string }).url, origin));
  });
  cdp.on('Network.responseReceived', (p) => {
    const r = p['response'] as { url: string; status: number };
    add(responseProblem(r.url, r.status));
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.enable');
  await cdp.send('Page.navigate', { url });
  await sleep(4000);
  if (new URL(url).pathname !== '/') add(await baseFetchProblem(url));
  const title = (await cdp.send('Runtime.evaluate', {
    expression: 'document.title',
    returnByValue: true,
  })) as { result: { value: string } };
  const shot = (await cdp.send('Page.captureScreenshot', { format: 'png' })) as { data: string };
  writeFileSync(join(out, 'smoke-title.png'), Buffer.from(shot.data, 'base64'));
  if (!title.result.value) problems.push('page has no title');
  return problems;
}
