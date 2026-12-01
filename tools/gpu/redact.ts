// Redaction for GPU tool output. Fresh code, shaped like the sibling repo's tools/ci/redact.ts
// (ported from tamingTheElements@d93b5efeb, same idea only). Output gets pasted into tickets and commits.

const IPV4 =
  /(?<![\w.])(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?:25[0-5]|2[0-4]\d|1?\d?\d)){3}(?![\w.])/g;

const IPV6 =
  /(?<![\w:])(?:(?:[0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{0,4}::(?:[0-9a-f]{1,4}:){0,6}[0-9a-f]{0,4})(?![\w:])/gi;

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Hide known secret strings (alias, host, user, key path), any IPv4, user@host,
 * private key paths and home paths. `known` values shorter than 2 characters are ignored.
 */
export function redact(text: string, known: readonly string[] = []): string {
  const list = known.filter((k) => k.length >= 2).sort((a, b) => b.length - a.length);
  // Secrets and user@host first (so the host part is caught whole), then known values
  // (case-insensitive, so a bare hostname is caught), then the path rewrites.
  let out = text
    .replace(
      /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/g,
      '<private-key>',
    )
    .replace(/Bearer\s+[\w.~+/=-]+/gi, 'Bearer <token>')
    .replace(/\bgh[pousr]_[A-Za-z0-9]{8,}/g, '<token>')
    .replace(/\b(\w*(?:key|token|secret|password)\w*)=\S+/gi, '$1=<token>')
    .replace(/\b[0-9a-f]{32,}\b/gi, '<hex>')
    .replace(/(?<![\w.-])[\w.-]+@(?=(?:\d{1,3}\.){3}\d{1,3}(?![\w.]))/g, '<user>@')
    .replace(IPV4, '<addr>')
    .replace(IPV6, '<addr>')
    .replace(/(?<![\w.-])[\w.-]+@[\w-]+(?:\.[\w-]+)*/g, '<user@host>');
  for (const k of list) out = out.replace(new RegExp(escapeRe(k), 'gi'), '<redacted>');
  return out
    .replace(/[A-Za-z]:\\Users\\[^\\\s]+\\\.ssh\\[^\s]*/gi, '<ssh-path>')
    .replace(/(?:~|(?:\/[\w.-]+){1,3})?\/\.ssh\/[\w./-]*/g, '<ssh-path>')
    .replace(/[A-Za-z]:\\Users\\[^\\\s]+\\/gi, '~\\')
    .replace(/\/(?:home|Users)\/[\w.-]+\//g, '~/')
    .replace(/\/root\//g, '~/');
}

/**
 * Message safe to print for any thrown value. Raw ssh stderr is never passed through:
 * only an Error's own message (already key-only for GpuError) is kept, redacted.
 */
export function safeMessage(err: unknown, known: readonly string[] = []): string {
  const msg = err instanceof Error ? err.message : 'unknown error';
  return redact(msg, known);
}
