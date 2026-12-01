import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { describe, it } from 'node:test';
import { GpuError } from '../gpu/errors.ts';
import { buildWslCommand, decodeWslOutput, MAX_LINE } from '../gpu/wsl.ts';

const cfg = { distro: 'Ubuntu-test' };

function scriptOf(line: string): string {
  const m = /echo ([A-Za-z0-9+/=]+) \| base64 -d/.exec(line);
  assert.ok(m);
  return Buffer.from(m[1] as string, 'base64').toString('utf8');
}

describe('buildWslCommand', () => {
  const nasty = [`it's "q"`, '$HOME `id`', 'a;b|c&d', 'line1\nline2', 'back\\slash'];
  it('is one line with no raw metacharacters', () => {
    const line = buildWslCommand(['echo', ...nasty], cfg);
    // The only `$` is the fixed command substitution that decodes the base64 script.
    assert.ok(!/[\r\n`;]/.test(line));
    assert.equal(line.split('$').length, 2);
    assert.ok(/\$\(echo [A-Za-z0-9+/=]+ \| base64 -d\)"$/.test(line));
    assert.ok(line.startsWith('wsl -d Ubuntu-test --cd ~ -- '));
  });
  it('round-trips every argument through a real bash', () => {
    const script = scriptOf(buildWslCommand(['printf', '%s\\n', ...nasty], cfg));
    const r = spawnSync('bash', ['-c', script], { encoding: 'utf8' });
    assert.equal(r.stdout, nasty.join('\n') + '\n');
  });
  it('delivers stdin to the command (put round-trip through real local bash)', () => {
    const PAYLOAD = 'payload \u00e9\nline2 $HOME `x`\n';
    const line = buildWslCommand(['bash', '-c', 'cat > "$1"', '_', '/dev/stdout'], cfg);
    const tail = line.slice(line.indexOf('-- ') + 3);
    const r = spawnSync('bash', ['-c', tail], { input: PAYLOAD, encoding: 'utf8' });
    assert.equal(r.stdout, PAYLOAD);
  });
  it('throws when too long, empty, or the distro is odd', () => {
    assert.throws(() => buildWslCommand(['echo', 'x'.repeat(MAX_LINE)], cfg), GpuError);
    assert.throws(() => buildWslCommand([], cfg), GpuError);
    assert.throws(() => buildWslCommand(['true'], { distro: 'a b;c' }), GpuError);
  });
});

describe('decodeWslOutput', () => {
  const text = 'héllo\nwörld ✓';
  const le = Buffer.from(text, 'utf16le');
  it('decodes UTF-16LE with and without BOM, BE with BOM, and UTF-8 equal', () => {
    assert.equal(decodeWslOutput(le), text);
    assert.equal(decodeWslOutput(Buffer.concat([Buffer.from([0xff, 0xfe]), le])), text);
    assert.equal(
      decodeWslOutput(
        Buffer.from(le).swap16().length
          ? Buffer.concat([Buffer.from([0xfe, 0xff]), Buffer.from(le).swap16()])
          : le,
      ),
      text,
    );
    assert.equal(decodeWslOutput(Buffer.from(text, 'utf8')), text);
    assert.equal(decodeWslOutput(Buffer.from('﻿plain', 'utf8')), 'plain');
    assert.equal(decodeWslOutput(Buffer.alloc(0)), '');
  });
});
