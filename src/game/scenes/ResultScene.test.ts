import { describe, expect, it, vi } from 'vitest';
import type { FactCard } from '../../story/types';

vi.mock('phaser', () => ({ default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } } }));

const { ResultFlow, ResultScene, outcomeText, RESULT_CONTINUE_EVENT } = await import('./ResultScene');

const card: FactCard = { id: 'f1', title: 'T', body: 'B', tag: 'established' } as FactCard;

describe('ResultFlow', () => {
  it('shows outcome, then facts, then continues exactly once', () => {
    const go = vi.fn();
    const flow = new ResultFlow([card], go);
    expect(flow.current).toBe('outcome');
    expect(flow.actionLabel).toBe('See the fact');
    expect(flow.advance()).toBe(false);
    expect(flow.current).toBe('facts');
    expect(flow.actionLabel).toBe('Continue');
    expect(flow.advance()).toBe(true);
    expect(flow.advance()).toBe(false);
    expect(go).toHaveBeenCalledOnce();
  });
  it('continues straight away when there are no facts', () => {
    const go = vi.fn();
    const flow = new ResultFlow([], go);
    expect(flow.advance()).toBe(true);
    expect(go).toHaveBeenCalledOnce();
  });
});

describe('outcomeText', () => {
  it('is kind for a skip and never says lost', () => {
    const r = { chapterId: 'c', miniGameId: 'm', outcome: 'skipped', failedAttempts: 2 } as never;
    expect(outcomeText(r).title).toBe('On we go!');
    expect(JSON.stringify(outcomeText(r)).toLowerCase()).not.toMatch(/lose|lost|fail|game over/);
  });
});

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  dataset: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  className = '';
  title = '';
  type = '';
  removed = false;
  ownerDocument = { createElement: (t: string) => new FakeEl(t) };
  constructor(readonly tag: string) {}
  setAttribute(): void {}
  append(...c: FakeEl[]): void {
    this.children.push(...c);
  }
  addEventListener(n: string, f: () => void): void {
    this.listeners.set(n, f);
  }
  removeEventListener(n: string): void {
    this.listeners.delete(n);
  }
  remove(): void {
    this.removed = true;
  }
  focus(): void {}
}

describe('ResultScene', () => {
  it('walks outcome -> fact card -> continue and tears down on shutdown', () => {
    const body = new FakeEl('body');
    vi.stubGlobal('document', { createElement: (t: string) => new FakeEl(t), body });
    const scene = new ResultScene() as unknown as {
      create(d: unknown): void;
      events: { once: (e: string, f: () => void, c: unknown) => void; emit: ReturnType<typeof vi.fn>; off: () => void };
    };
    const handlers: Record<string, () => void> = {};
    scene.events = {
      once: (e, f, c) => (handlers[e] = f.bind(c)),
      emit: vi.fn(),
      off: () => undefined,
    };
    const onContinue = vi.fn();
    scene.create({ facts: [card], onContinue });
    const root = body.children[0] as FakeEl;
    const button = (): FakeEl => root.children[root.children.length - 1] as FakeEl;
    expect(button().textContent).toBe('See the fact');
    button().listeners.get('click')?.();
    expect(root.children.some((c) => c.tag === 'article')).toBe(true);
    expect(button().textContent).toBe('Continue');
    button().listeners.get('click')?.();
    expect(onContinue).toHaveBeenCalledOnce();
    expect(scene.events.emit).toHaveBeenCalledWith(RESULT_CONTINUE_EVENT);
    const btn = button();
    handlers['shutdown']?.();
    expect(root.removed).toBe(true);
    expect(btn.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});
