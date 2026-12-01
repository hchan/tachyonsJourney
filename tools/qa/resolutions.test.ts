import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { SIZES, checkMeasure, type Measure } from './resolutions.ts';

const box = { left: 0, top: 0, width: 1280, height: 720 };
const base = (): Measure => ({
  phaser: { css: box, buffer: { width: 1280, height: 720 } },
  three: box,
  threeBuffer: { width: 1280, height: 720 },
  viewport: { width: 1280, height: 720 },
  overlays: [{ label: 'ok', box: { left: 10, top: 10, width: 100, height: 100 } }],
  buttons: [{ label: 'b', box: { left: 10, top: 10, width: 50, height: 50 } }],
});
const all = (m: Measure): string[] => {
  const f = checkMeasure(m);
  return [...f.hard, ...f.soft];
};

describe('matrix checks', () => {
  it('includes 5120x2880', () => {
    assert.ok(SIZES.some((s) => s.width === 5120 && s.height === 2880));
  });
  it('passes a clean measure', () => {
    assert.deepEqual(all(base()), []);
  });
  it('fails when the three buffer differs from the Phaser buffer', () => {
    const m = base();
    m.threeBuffer = { width: 2400, height: 1350 };
    assert.match(all(m).join('\n'), /three buffer/);
  });
  it('fails when an overlay or button leaves the viewport', () => {
    const m = base();
    m.overlays = [{ label: 'dlg', box: { left: 0, top: 700, width: 100, height: 100 } }];
    m.buttons = [{ label: 'Done', box: { left: 1250, top: 10, width: 50, height: 50 } }];
    const out = all(m).join('\n');
    assert.match(out, /overlay "dlg" leaves the viewport/);
    assert.match(out, /button "Done" leaves the viewport/);
  });
});
