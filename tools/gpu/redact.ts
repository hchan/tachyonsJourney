// Redaction for GPU tool output. Fresh code, shaped like the sibling repo's tools/ci/redact.ts
// (ported from tamingTheElements@d93b5efeb, same idea only). Output gets pasted into tickets and commits.

const IPV4 = /(?<![\w.])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\w.])/g;

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Hide known secret strings (alias, host, user, key path), any IPv4, user@host,
 * private key paths and home paths. `known` values shorter than 2 characters are ignored.
 */
export function redact(text: string, known: readonly string[] = []): string {
  const list = known.filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
  // Pattern passes run first so user@host is caught whole; known values then mop up the rest.
  let out = text
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g, '<private-key>')
    .replace(/(?<![\w.-])[\w.-]+@(?=(?:\d{1,3}\.){3}\d{1,3}(?![\w.]))/g, '<user>@')
    .replace(IPV4, '<addr>')
    .replace(/(?<![\w.-])[\w.-]+@[\w-]+(?:\.[\w-]+)+/g, '<user@host>')
    .replace(/(?:~|\/[\w.-]+)?\/\.ssh\/[\w./-]*/g, '<ssh-path>')
    .replace(/\/home\/[\w.-]+\//g, '~/')
    .replace(/\/Users\/[\w.-]+\//g, '~/');
  for (const k of list) out = out.replace(new RegExp(escapeRe(k), 'g'), '<redacted>');
  return out;
}

/**
 * Message safe to print for any thrown value. Raw ssh stderr is never passed through:
 * only an Error's own message (already key-only for GpuError) is kept, redacted.
 */
export function safeMessage(err: unknown, known: readonly string[] = []): string {
  const msg = err instanceof Error ? err.message : 'unknown error';
  return redact(msg, known);
}
