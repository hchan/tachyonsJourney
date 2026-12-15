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
];
const urlRule = /https?:\/\/[^\s'"`)<>\\]+/g;
// Allowed: XML namespace identifiers (SVG, XHTML; never fetched) and the text Phaser prints in
// its console banner / default gameURL (a string, never requested).
const allowedUrl = /^https?:\/\/(www\.w3\.org\/(2000\/svg|1999\/xhtml)|phaser\.io\/?)$/;

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const findings: string[] = [];

function scan(file: string, withApis: boolean): void {
  const rel = relative(root, file).split('\\').join('/');
  readFileSync(file, 'utf8')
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
  for (const f of walk(dist)) if (/\.(js|css|html|json|svg|webmanifest)$/.test(f)) scan(f, false);
}

if (findings.length > 0) {
  console.error(findings.join('\n'));
  process.exit(1);
}
console.log('no-network: clean');
