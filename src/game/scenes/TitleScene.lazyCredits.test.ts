import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));
vi.mock('../../three/ThreeHost', () => ({ getThreeHost: vi.fn() }));
vi.mock('../../three/stages/PlanetStage', () => ({ PlanetStage: class {} }));
const credits = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('../ui/CreditsPanel', () => ({ openCreditsPanel: credits.open }));
/** Set to make `creditsRows` throw once; otherwise the real rows are read. */
const rows = vi.hoisted(() => ({ error: undefined as Error | undefined }));
vi.mock('../ui/creditsSource', async (importOriginal) => {
  const real = await importOriginal<typeof import('../ui/creditsSource')>();
  return {
    creditsRows: () => {
      const error = rows.error;
      rows.error = undefined;
      if (error) throw error;
      return real.creditsRows();
    },
  };
});

const { createTitleController, openCreditsLazy, TITLE_TEXTS } = await import('./TitleScene');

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

describe('Credits that do not open (T-2100)', () => {
  const open = (lazy = openCreditsLazy) => {
    const order: string[] = [];
    const handle = lazy(fakeDoc, new FakeEl('div') as unknown as HTMLElement, {
      onClose: () => order.push('close'),
      onError: () => order.push('error'),
    });
    return { order, handle };
  };

  const throwing = [
    {
      what: 'openCreditsPanel',
      arm: (error: Error) =>
        credits.open.mockImplementationOnce(() => {
          throw error;
        }),
    },
    { what: 'creditsRows', arm: (error: Error) => (rows.error = error) },
  ];
  for (const t of throwing) {
    it(`a throw from ${t.what} is logged once and recovers`, async () => {
      credits.open.mockReset();
      const boom = new Error('open broke');
      t.arm(boom);
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { order, handle } = open();
      await vi.waitFor(() => expect(order).toEqual(['close', 'error']));
      await tick();
      handle.close();
      expect(order).toEqual(['close', 'error']);
      expect(log.mock.calls).toEqual([['Credits could not open', boom]]);
      log.mockRestore();
    });
  }

  it('a cancelled open stays silent', async () => {
    credits.open.mockReset();
    rows.error = new Error('open broke');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { order, handle } = open();
    handle.close();
    await Promise.all([import('../ui/CreditsPanel'), import('../ui/creditsSource')]);
    await tick();
    expect(order).toEqual([]);
    expect(log).not.toHaveBeenCalled();
    rows.error = undefined;
    log.mockRestore();
  });

  // Last: it replaces the module mock.
  it('a failed load recovers and logs nothing', async () => {
    credits.open.mockReset();
    vi.resetModules();
    vi.doMock('../ui/CreditsPanel', () => {
      throw new Error('chunk failed');
    });
    const fresh = await import('./TitleScene');
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { order } = open(fresh.openCreditsLazy);
    await vi.waitFor(() => expect(order).toEqual(['close', 'error']));
    await tick();
    expect(order).toEqual(['close', 'error']);
    expect(credits.open).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
    vi.doUnmock('../ui/CreditsPanel');
  });
});
