import assert from 'node:assert/strict';
import { test } from 'node:test';
import { chromeArgs, GPU_ENV } from './chrome-flags.ts';

const P = '/p/profile-1';

test('swiftshader args equal the historic list', () => {
  assert.deepEqual(chromeArgs({ profile: P, gl: 'swiftshader' }), [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${P}`,
    '--use-gl=angle',
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--window-size=1280,720',
    '--no-first-run',
    '--no-default-browser-check',
    '--mute-audio',
    '--autoplay-policy=user-gesture-required',
    '--disable-renderer-backgrounding',
    '--disable-background-timer-throttling',
    '--disable-backgrounding-occluded-windows',
    'about:blank',
  ]);
});

test('gpu profile has no swiftshader and keeps the safety flags', () => {
  const args = chromeArgs({ profile: P, gl: 'gpu' });
  assert.ok(!args.some((a) => a.toLowerCase().includes('swiftshader')));
  for (const f of [
    '--headless=new',
    '--remote-debugging-port=0',
    '--mute-audio',
    '--autoplay-policy=user-gesture-required',
    '--use-gl=angle',
    '--use-angle=gl-egl',
    '--ozone-platform=headless',
    '--ignore-gpu-blocklist',
    '--enable-gpu-rasterization',
  ]) {
    assert.ok(args.includes(f), f);
  }
});

test('gpu profile needs no X display: EGL on ANGLE, headless ozone, never the GLX backend', () => {
  const args = chromeArgs({ profile: P, gl: 'gpu' });
  assert.ok(!args.includes('--use-angle=gl'));
  assert.ok(args.includes('--use-angle=gl-egl'));
});

test('extra is appended after the page url and the profile is passed through', () => {
  const args = chromeArgs({ profile: P, gl: 'gpu', extra: ['--foo', '--bar=1'] });
  assert.deepEqual(args.slice(-2), ['--foo', '--bar=1']);
  assert.ok(args.includes(`--user-data-dir=${P}`));
});

test('GPU_ENV selects the d3d12 gallium driver and the NVIDIA adapter', () => {
  assert.deepEqual(GPU_ENV, { GALLIUM_DRIVER: 'd3d12', MESA_D3D12_DEFAULT_ADAPTER_NAME: 'NVIDIA' });
});
