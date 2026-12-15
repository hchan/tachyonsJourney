// No network or tracker scan (T-0273). Project rule: no analytics, trackers, accounts or
// runtime network calls. Usage: node tools/ci/no-network.ts [rootDir]
// Exit 0 clean, 1 findings (printed as `file:line rule`, nothing else).
//
// Two scopes, on purpose:
//  - src/** and index.html (our code): network API names AND external absolute URLs.
//  - dist/ (if present): external absolute URLs only. The bundled Phaser and three
//    mention fetch/XMLHttpRequest in loader code we never call, so API names there would
//    always be false positives; an external URL in the bundle is what matters.
// The SVG/XHTML namespace URIs and Phaser's banner text (https://phaser.io) are allowed. tools/qa is dev-only and not scanned.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.argv[2] ?? join(import.meta.dirname, '..', '..');

const apiRules: [string, RegExp][] = [
  ['fetch', /\bfetch\s*\(/],
  ['XMLHttpRequest', /\bXMLHttpRequest\b/],
  ['WebSocket', /\bnew\s+WebSocket\b/],
  ['EventSource', /\bnew\s+EventSource\b/],
  ['sendBeacon', /\bsendBeacon\b/],
  ['RTCPeerConnection', /\bRTCPeerConnection\b/],
  ['WebTransport', /\bnew\s+WebTransport\b/],
  ['serviceWorker.register', /\bserviceWorker\s*\.\s*register\b/],
  ['importScripts', /\bimportScripts\s*\(/],
  ['window.open', /\bwindow\s*\.\s*open\s*\(/],
  // open on another name for the global, a bracket call, or a destructured open. A bare
  // `open(` is NOT flagged: local helpers and test functions are called open() all over src.
  ['window.open', /\b(?:globalThis|self|top|parent)\s*\.\s*open\s*\(/],
  ['window.open', /\b(?:window|globalThis|self|top|parent)\s*\[\s*['"`]open['"`]\s*\]/],
  ['window.open', /\{[^}]*\bopen\b[^}]*\}\s*=\s*(?:window|globalThis|self|top|parent)\b/],
];
// Absolute http(s)/ws(s) URLs, plus protocol-relative //host.tld URLs right after a quote or `(`.
const urlRule = /(?:(?:https?|wss?):\/\/|(?<=['"`(=])\/\/(?=[a-z0-9-]+\.[a-z]))[^\s'"`)<>\\]+/gi;
// Allowed: XML namespace identifiers (SVG, XHTML; never fetched) and the text Phaser prints in
// its console banner / default gameURL (a string, never requested).
const allowedUrl = /^https?:\/\/(www\.w3\.org\/(2000\/svg|1999\/xhtml)|phaser\.io\/?)$/;

// Blank out // and /* */ comments in script files (newlines kept, so line numbers hold). A small
// string-aware scanner: ' " ` open strings, so a // inside a string is not a comment. Test files
// under src are scanned like any other code (no exemption). Regex literals holding a quote can
// confuse it; the fail-safe is more scanning, not less, because a string state ends at newline.
function stripComments(text: string): string {
  let out = '';
  let i = 0;
  let str = '';
  while (i < text.length) {
    const c = text[i];
    const n = text[i + 1];
    if (str) {
      out += c;
      if (c === '\\') {
        out += n ?? '';
        i += 2;
        continue;
      }
      if (c === str || (c === '\n' && str !== '`')) str = '';
      i++;
    } else if (c === '/' && n === '/') {
      while (i < text.length && text[i] !== '\n') i++;
    } else if (c === '/' && n === '*') {
      const end = text.indexOf('*/', i + 2);
      const stop = end < 0 ? text.length : end + 2;
      out += text.slice(i, stop).replace(/[^\n]/g, ' ');
      i = stop;
    } else {
      if (c === "'" || c === '"' || c === '`') str = c;
      out += c;
      i++;
    }
  }
  return out;
}

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const findings: string[] = [];

function scan(file: string, withApis: boolean): void {
  const rel = relative(root, file).split('\\').join('/');
  const raw = readFileSync(file, 'utf8');
  (/\.(ts|tsx|js|mjs|cjs)$/.test(file) && withApis ? stripComments(raw) : raw)
    .split('\n')
    .forEach((line, i) => {
      const at = `${rel}:${i + 1}`;
      if (withApis) {
        for (const [name, re] of apiRules) if (re.test(line)) findings.push(`${at} ${name}`);
      }
      for (const m of line.matchAll(urlRule)) {
        if (!allowedUrl.test(m[0])) findings.push(`${at} external-url`);
      }
    });
}

const srcDir = join(root, 'src');
if (existsSync(srcDir)) for (const f of walk(srcDir)) scan(f, true);
const html = join(root, 'index.html');
if (existsSync(html)) scan(html, true);
const dist = join(root, 'dist');
if (existsSync(dist) && statSync(dist).isDirectory()) {
  for (const f of walk(dist)) if (/\.(m?js|css|html|json|svg|webmanifest)$/.test(f)) scan(f, false);
}

if (findings.length > 0) {
  console.error(findings.join('\n'));
  process.exit(1);
}
console.log('no-network: clean');
