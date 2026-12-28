import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
vi.mock('../../three/ThreeHost', () => ({ getThreeHost: vi.fn() }));
vi.mock('../../three/stages/PlanetStage', () => ({ PlanetStage: class {} }));
const credits = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('../ui/CreditsPanel', () => ({ openCreditsPanel: credits.open }));

const { createTitleController, TITLE_TEXTS } = await import('./TitleScene');

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  type = '';
  constructor(readonly tag: string) {}
  setAttribute(): void {}
  removeAttribute(): void {}
  replaceChildren(...c: FakeEl[]): void {
    this.children = c;
  }
  appendChild(c: FakeEl): void {
    this.children.push(c);
  }
  addEventListener(n: string, f: () => void): void {
    this.listeners.set(n, f);
  }
  removeEventListener(n: string): void {
    this.listeners.delete(n);
  }
  remove(): void {}
  focus(): void {}
}
const fakeDoc = { createElement: (t: string) => new FakeEl(t) } as unknown as Document;
const tick = () => new Promise((r) => setTimeout(r, 0));

function make() {
  const ctl = createTitleController({
    doc: fakeDoc,
    host: new FakeEl('div') as unknown as HTMLElement,
    director: () => undefined,
    storage: undefined,
    osPrefersReduced: () => false,
  });
  const click = () =>
    (ctl.dom.buttons.find((b) => b.textContent === 'Credits') as unknown as FakeEl).listeners.get(
      'click',
    )?.();
  return { ctl, click };
}

describe('TitleScene lazy Credits', () => {
  it('has no static import of CreditsPanel or creditsSource', () => {
    const src = readFileSync(new URL('./TitleScene.ts', import.meta.url), 'utf8');
    expect(src).not.toMatch(/^import\s+(?!type\b)[^;]*from\s+'\.\.\/ui\/CreditsPanel'/m);
    expect(src).not.toMatch(/^import\s+(?!type\b)[^;]*from\s+'\.\.\/ui\/creditsSource'/m);
  });

  it('opens the panel once with parsed rows, and a double click is ignored', async () => {
    credits.open.mockReset();
    const close = vi.fn();
    credits.open.mockReturnValue({ root: {}, close });
    const { ctl, click } = make();
    click();
    click();
    await vi.waitFor(() => expect(credits.open).toHaveBeenCalled());
    await tick();
    expect(credits.open).toHaveBeenCalledOnce();
    const opts = credits.open.mock.calls[0]?.[2] as { rows: unknown[] };
    expect(opts.rows.length).toBeGreaterThan(0);
    ctl.dispose();
    expect(close).toHaveBeenCalledOnce();
  });

  it('does not open if the controller is disposed before the import resolves', async () => {
    credits.open.mockReset();
    const { ctl, click } = make();
    click();
    ctl.dispose();
    await Promise.all([import('../ui/CreditsPanel'), import('../ui/creditsSource')]);
    await tick();
    expect(credits.open).not.toHaveBeenCalled();
  });

  it('can be opened again after the panel closes', async () => {
    credits.open.mockReset();
    credits.open.mockReturnValue({ root: {}, close: vi.fn() });
    const { click } = make();
    click();
    await vi.waitFor(() => expect(credits.open).toHaveBeenCalledTimes(1));
    (credits.open.mock.calls[0]?.[2] as { onClose(): void }).onClose();
    click();
    await vi.waitFor(() => expect(credits.open).toHaveBeenCalledTimes(2));
  });

  it('shows a status line when the code cannot be loaded', () => {
    expect(TITLE_TEXTS.creditsFailed).toBe('Could not open the Credits. Please try again.');
  });
});
