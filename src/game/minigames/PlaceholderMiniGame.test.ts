import { describe, expect, it, vi } from 'vitest';
import type { MiniGameInit, MiniGameResult, MiniGameSpec } from '../../story/types';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const { MiniGameFlow } = await import('./MiniGameScene');
const { buildPlaceholderDom } = await import('./PlaceholderMiniGame');

const spec: MiniGameSpec = {
  id: 'demo',
  family: 'tap-sync',
  mission: 'Do the thing',
  howToPlay: 'Tap it',
  hint: 'Gently',
};

describe('MiniGameFlow.unavailable', () => {
  it('emits one skipped result with 0 failed attempts, then nothing', () => {
    const out: MiniGameResult[] = [];
    const flow = new MiniGameFlow({ chapterId: 'c', spec } as unknown as MiniGameInit, (r) => out.push(r));
    expect(flow.skip()).toBe(false);
    expect(flow.unavailable()).toBe(true);
    expect(flow.unavailable()).toBe(false);
    expect(out).toEqual([{ chapterId: 'c', miniGameId: 'demo', outcome: 'skipped', failedAttempts: 0 }]);
  });
  it('after one fail() reports failedAttempts 1; later win() or skip() return false', () => {
    const out: MiniGameResult[] = [];
    const flow = new MiniGameFlow({ chapterId: 'c', spec } as unknown as MiniGameInit, (r) => out.push(r));
    flow.fail();
    expect(flow.unavailable()).toBe(true);
    expect(flow.win()).toBe(false);
    expect(flow.skip()).toBe(false);
    expect(out).toEqual([{ chapterId: 'c', miniGameId: 'demo', outcome: 'skipped', failedAttempts: 1 }]);
  });
});

interface Fake {
  tag: string;
  textContent: string;
  kids: Fake[];
  click?: () => void;
  style: Record<string, string>;
  setAttribute(): void;
  appendChild(c: Fake): void;
  addEventListener(_: string, f: () => void): void;
}

describe('buildPlaceholderDom', () => {
  it('says coming soon, has Continue and no Done or Win button', () => {
    const made: Fake[] = [];
    const doc = {
      createElement: (tag: string) => {
        const el: Fake = {
          tag, textContent: '', style: {}, kids: [],
          setAttribute() {},
          appendChild(c) { el.kids.push(c); },
          addEventListener(_, f) { el.click = f; },
        };
        made.push(el);
        return el;
      },
    } as unknown as Document;
    const onContinue = vi.fn();
    const dom = buildPlaceholderDom(doc, onContinue);
    const texts = made.map((m) => m.textContent);
    expect(texts.join(' ')).not.toMatch(/Mission/);
    expect(texts.join(' ')).toMatch(/coming soon/i);
    expect(texts).toContain('Continue');
    expect(texts.join(' ')).not.toMatch(/\b(done|win)\b/i);
    (dom.continueButton as unknown as Fake).click?.();
    expect(onContinue).toHaveBeenCalledOnce();
  });
});
