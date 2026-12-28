import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';

vi.mock('phaser', () => ({
  default: { Scene: class {}, Scenes: { Events: { SHUTDOWN: 'shutdown', DESTROY: 'destroy' } } },
}));

const hostMock = vi.hoisted(() => ({
  getThreeHost: vi.fn(),
  stages: [] as Array<{
    dispose: ReturnType<typeof vi.fn>;
    options: { words?: () => unknown; tachyon?: () => unknown };
  }>,
}));
const exploreMod = vi.hoisted(() => ({ loaded: 0, open: vi.fn() }));
vi.mock('../ui/ExplorePanel', () => {
  exploreMod.loaded += 1;
  return { openExplorePanel: exploreMod.open };
});
const factMod = vi.hoisted(() => ({ open: vi.fn() }));
vi.mock('../ui/FactBookPanel', () => ({ openFactBookPanel: factMod.open }));
const panelMod = vi.hoisted(() => ({
  settings: vi.fn(),
  chapters: vi.fn(),
}));
vi.mock('../ui/SettingsPanel', () => {
  return { openSettingsPanel: panelMod.settings };
});
vi.mock('../ui/ChapterSelectPanel', () => {
  return { openChapterSelect: panelMod.chapters };
});
vi.mock('../../three/ThreeHost', () => ({ getThreeHost: hostMock.getThreeHost }));
vi.mock('../../three/stages/PlanetStage', () => ({
  PlanetStage: class {
    dispose = vi.fn();
    setReducedMotion = vi.fn();
    constructor(
      _three: unknown,
      readonly options: { words?: () => unknown; tachyon?: () => unknown },
    ) {
      hostMock.stages.push(this);
    }
  },
}));

import { newSave } from '../../core/contracts';
import { contrastRatio } from '../../core/contrast';
import { SAVE_KEY } from '../../core/save';
import { applySettings } from '../ui/applySettings';
import { bodyFontStack, plainDisplayFontStack } from '../ui/fonts';
import { CAPTION_CLEAR } from '../ui/SoundCaption';
import { CONTEXT_LOSS_FALLBACK_MS } from './storyStage';

const {
  titleScale,
  PULSE_MIN,
  PULSE_MAX,
  buildTitleDom,
  starField,
  canContinue,
  TitleScene,
  createTitleController,
  PREVIEW_LABEL_TEXT,
  TITLE_TEXTS,
  openExploreLazy,
  openFactBookLazy,
  openSettingsLazy,
  openChapterSelectLazy,
  TITLE_BUTTONS_CSS,
  TITLE_LINK_CLEAR_CSS,
  TITLE_CAPTION_CSS,
  TITLE_FIT_CSS,
} = await import('./TitleScene');

class FakeEl {
  children: FakeEl[] = [];
  style: Record<string, string> = {};
  listeners = new Map<string, () => void>();
  textContent = '';
  type = '';
  removed = false;
  constructor(readonly tag: string) {}
  attrs: Record<string, string> = {};
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  removeAttribute(k: string): void {
    delete this.attrs[k];
  }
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
  remove(): void {
    this.removed = true;
  }
  focus(): void {}
}
const fakeDoc = { createElement: (t: string) => new FakeEl(t) } as unknown as Document;

describe('titleScale', () => {
  it('goes min -> 1.0 -> min over 3 s', () => {
    expect(titleScale(0)).toBeCloseTo(PULSE_MIN);
    expect(titleScale(1500)).toBeCloseTo(1);
    expect(titleScale(3000)).toBeCloseTo(PULSE_MIN);
    expect(titleScale(750)).toBeGreaterThan(PULSE_MIN);
    expect(titleScale(750)).toBeLessThan(1);
  });
  it('is time based and holds full size in reduced motion', () => {
    expect(titleScale(4500)).toBeCloseTo(titleScale(1500));
  });
  it('keeps the title at least 48px even at the smallest pulse', () => {
    const a = buildTitleDom(fakeDoc, {
      showContinue: false,
      onNewGame: vi.fn(),
      onContinue: vi.fn(),
    });
    const size = a.heading.style['fontSize'] ?? '';
    expect(size).toContain('var(--ui-scale');
    const px = parseFloat(/calc\((\d+)px/.exec(size)?.[1] ?? '0');
    expect(px * titleScale(0)).toBeGreaterThanOrEqual(48);
    expect(px).toBeGreaterThan(24); // larger than the 1.5rem buttons
    expect(titleScale(700, true)).toBe(1);
  });
});

describe('starField / canContinue', () => {
  it('makes a repeatable sky', () => {
    expect(starField(10)).toEqual(starField(10));
    expect(starField(10)).toHaveLength(10);
  });
  it('continues only with progress, never throws', () => {
    expect(canContinue(undefined)).toBe(false);
    expect(canContinue({ getItem: () => null, setItem: () => {}, removeItem: () => {} })).toBe(
      false,
    );
    expect(
      canContinue({
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {},
        removeItem: () => {},
      }),
    ).toBe(false);
  });
});

describe('buildTitleDom', () => {
  it('has a yellow h1 and wired buttons; Continue only when asked', () => {
    const onNewGame = vi.fn();
    const onContinue = vi.fn();
    const a = buildTitleDom(fakeDoc, { showContinue: true, onNewGame, onContinue });
    expect(a.heading.textContent).toBe("Tachyon's Journey");
    expect(a.heading.style.color).toBe('#ffe14d');
    (a.newButton as unknown as FakeEl).listeners.get('click')?.();
    (a.continueButton as unknown as FakeEl).listeners.get('click')?.();
    expect(onNewGame).toHaveBeenCalledOnce();
    expect(onContinue).toHaveBeenCalledOnce();
    const b = buildTitleDom(fakeDoc, { showContinue: false, onNewGame, onContinue });
    expect(b.continueButton).toBeNull();
  });
});

describe('buildTitleDom short viewport', () => {
  it('wraps the buttons into rows on short screens, never into columns (T-1840)', () => {
    const a = buildTitleDom(fakeDoc, {
      showContinue: true,
      onNewGame: vi.fn(),
      onContinue: vi.fn(),
    });
    const root = a.root as unknown as FakeEl;
    const list = root.children.find((c) => c.tag === 'div');
    expect(list?.attrs['data-title-buttons']).toBe('');
    expect(list?.style['flexWrap']).toBe('wrap');
    expect(list?.style['maxWidth']).toBe('100%');
    // A height cap is what made columns that added up to more than the window.
    expect(list?.style['maxHeight']).toBeUndefined();
    // Inline direction would beat the style sheet, so it must not be set.
    expect(list?.style['flexDirection']).toBeUndefined();
    const css = root.children.find((c) => c.tag === 'style')?.textContent ?? '';
    const [tall, short] = css.split('@media (max-height:762px), (max-width:1355px)');
    expect(tall).toBe('[data-title-buttons]{flex-direction:column}');
    expect(short).toBe(`{[data-title-buttons]{flex-direction:row}}${TITLE_LINK_CLEAR_CSS}`);
    expect(root.style['justifyContent']).toBe('safe center');
    for (const b of list?.children ?? []) {
      expect(b.style['maxWidth']).toBe('100%');
      expect(b.style['whiteSpace']).toBe('normal');
    }
    expect(root.style['overflowY']).toBe('auto');
  });
});

describe('title button layout switch', () => {
  /** Whether the rows rule applies: any entry of the media list matching is enough. */
  const rows = (width: number, height: number): boolean => {
    const list = /@media ([^{]+)\{/.exec(TITLE_BUTTONS_CSS)![1]!.split(',');
    return list.some((entry) => {
      const m = /^\s*\(max-(width|height):(\d+)px\)\s*$/.exec(entry)!;
      return (m[1] === 'width' ? width : height) <= Number(m[2]);
    });
  };

  // One column needs a 763px tall picture: min(window height, 9/16 of its width).
  it.each([
    [1280, 700],
    [1280, 720],
    [1366, 720],
    [1024, 768],
    [1280, 900],
    [1920, 762],
    [1355, 900],
  ])('wraps into rows at %ix%i, where one column does not fit', (width, height) => {
    expect(rows(width, height)).toBe(true);
  });

  it.each([
    [1356, 763],
    [1366, 769],
    [1920, 763],
    [1920, 1080],
  ])('keeps one column at %ix%i, where it fits', (width, height) => {
    expect(rows(width, height)).toBe(false);
  });
});

describe('sound captions over the title (T-1991)', () => {
  const SECTION = '.ui-root > section[aria-label="Title"]';
  const CAPTION = '.ui-root:has(> section[aria-label="Title"]) > .sound-caption';
  const build = (): FakeEl =>
    buildTitleDom(fakeDoc, { showContinue: false, onNewGame: vi.fn(), onContinue: vi.fn() })
      .root as unknown as FakeEl;
  /** The rules outside the media block, and the block itself. */
  const plain = (): string => String(TITLE_CAPTION_CSS).split('@media ')[0]!;
  const column = (): string => String(TITLE_CAPTION_CSS).split('@media ')[1] ?? '';
  const body = (css: string, selector: string): string => {
    const found = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].find((m) => m[1] === selector);
    return found?.[2] ?? '';
  };

  it('puts its sheet in the section, so it goes when the title does', () => {
    const sheets = build().children.filter((c) => c.tag === 'style');
    expect(sheets.map((c) => c.textContent)).toContain(TITLE_CAPTION_CSS);
  });

  it('lifts the caption above the section, under the dialogs, and never lets it take a click', () => {
    const z = Number(/z-index:(\d+) !important/.exec(body(plain(), CAPTION))?.[1]);
    expect(z).toBeGreaterThan(Number(build().style['zIndex']));
    expect(z).toBeLessThan(20);
    expect(TITLE_CAPTION_CSS).not.toContain('pointer-events');
  });

  it('always leaves the caption its line, outside the scroll box, so nothing jumps or passes under', () => {
    expect(body(plain(), SECTION)).toBe(`border-top:${CAPTION_CLEAR} solid transparent`);
  });

  it('keeps the column centred in the whole picture while there is room to spare', () => {
    const gap = build().style['gap'];
    // Both spacers take back the gap they add; the lower one starts a caption line taller.
    expect(body(plain(), `${SECTION}::before`)).toBe(
      `content:"";flex:1 1 0px;margin-bottom:-${gap}`,
    );
    expect(body(plain(), `${SECTION}::after`)).toBe(
      `content:"";flex:1 1 ${CAPTION_CLEAR};margin-top:-${gap}`,
    );
  });

  it('gives one column at normal text no line, and the top-left corner instead', () => {
    // The exact other side of the rows query: no size, whole or fractional, is left between them.
    const rows = /@media ([^{]+)\{/.exec(TITLE_BUTTONS_CSS)![1]!;
    expect(column().split('{')[0]).toBe(`not (${rows.split(', ').join(' or ')})`);
    const inside = column().slice(column().indexOf('{') + 1, -1);
    const normal = 'html[data-text-size="normal"] ';
    expect(body(inside, `${normal}${SECTION}`)).toBe('border-top:0');
    expect(body(inside, `${normal}${SECTION}::before,${normal}${SECTION}::after`)).toBe(
      'content:none',
    );
    expect(body(inside, `${normal}${CAPTION}`)).toBe(
      'left:max(0.75rem, env(safe-area-inset-left)) !important;transform:none !important;' +
        // The heading starts about a fifth of the stage in: the box, padding and all, stops short.
        'max-width:calc(18% - 1.5rem) !important',
    );
  });

  it('draws the rows closer in a short window, so the title still opens at its top', () => {
    const short = String(TITLE_CAPTION_CSS).split('@media ')[2] ?? '';
    expect(short.split('{')[0]).toBe('(max-height:450px), (max-width:800px)');
    const inside = short.slice(short.indexOf('{') + 1, -1);
    expect(body(inside, SECTION)).toBe('gap:0.5rem !important');
    expect(body(inside, `${SECTION}::before`)).toBe('margin-bottom:-0.5rem');
    expect(body(inside, `${SECTION}::after`)).toBe('margin-top:-0.5rem');
  });
});

describe('title and the Privacy link', () => {
  /** The rule's border width in px, worked out for a window, a root font size and a UI scale. */
  const border = (width: number, height: number, rem: number, scale: number): number => {
    const value = /border-bottom:(.*) solid transparent\}/.exec(TITLE_LINK_CLEAR_CSS)![1]!;
    const sum = value
      .replaceAll('var(--ui-scale,1)', String(scale))
      .replace(/([\d.]+)rem/g, `($1 * ${rem})`)
      .replaceAll('100vh', String(height))
      .replaceAll('56.25vw', String(0.5625 * width))
      .replaceAll('px', '')
      .replaceAll('max(', 'Math.max(');
    return new Function(`return ${sum}`)() as number;
  };
  /** The link's top, measured up from the window's bottom edge, from its rule in index.html. */
  const linkTop = (): number => {
    const html = readFileSync('index.html', 'utf8');
    const rule = /#privacy-link \{([^}]*)\}/.exec(html)![1]!;
    const px = (name: string): number => Number(new RegExp(`\\b${name}: (\\d+)px`).exec(rule)![1]);
    return px('bottom') + px('min-height');
  };

  it('is part of the section and leaves normal text alone', () => {
    const { root } = buildTitleDom(fakeDoc, {
      showContinue: false,
      onNewGame: vi.fn(),
      onContinue: vi.fn(),
    }) as unknown as { root: FakeEl };
    expect(root.tag).toBe('section');
    expect(root.attrs['aria-label']).toBe('Title');
    expect(root.children.find((c) => c.tag === 'style')?.textContent).toContain(
      TITLE_LINK_CLEAR_CSS,
    );
    expect(TITLE_LINK_CLEAR_CSS.split('{')[0]).toBe(
      'html[data-text-size]:not([data-text-size="normal"]) section[aria-label="Title"]',
    );
  });

  it.each([
    [960, 540],
    [900, 506],
    [640, 360],
    [1920, 763],
  ])('ends the scrolling area above the link at %ix%i', (width, height) => {
    expect(border(width, height, 32, 0.75)).toBe(linkTop());
  });

  it('grows with a link taller than 44 px', () => {
    // 1920x763 at largest text: the link's 36px line makes it about 45px tall.
    expect(border(1920, 763, 32, 1.28)).toBeGreaterThan(linkTop());
  });

  it('gives up only what the black band under the picture does not already cover', () => {
    expect(border(1280, 900, 32, 1)).toBe(0); // 90px band
    expect(border(1024, 768, 32, 0.8)).toBe(0); // 96px band
    expect(border(960, 600, 32, 0.75)).toBe(linkTop() - 30);
  });
});

describe('TitleScene', () => {
  it('starts a new game via the Director, survives a missing one, and tears down', () => {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const newGame = vi.fn();
    const reg: { director?: Record<string, unknown> } = {};
    const remove = vi.fn();
    const scene = new TitleScene() as unknown as {
      create(): void;
      game: unknown;
      registry: { get: () => unknown };
      tweens: { addCounter: () => { remove: () => void } };
      scale: { width: number; height: number };
      cameras: { main: { setBackgroundColor: () => void } };
      add: {
        graphics: () => { fillStyle: () => void; fillCircle: () => void; destroy: () => void };
      };
      events: { once: (e: string, f: () => void, c: unknown) => void; off: () => void };
    };
    let shutdown: (() => void) | undefined;
    scene.game = { canvas: { parentElement: parent } };
    scene.registry = { get: () => reg.director, events: new CtxEmitter() } as never;
    scene.tweens = { addCounter: () => ({ remove }) };
    scene.scale = { width: 100, height: 100 };
    scene.cameras = { main: { setBackgroundColor: () => {} } };
    scene.add = { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) };
    scene.events = { once: (_e, f, c) => (shutdown = f.bind(c)), off: () => {} };
    scene.create();
    const root = parent.children[0] as FakeEl;
    const heading = root.children[0] as FakeEl;
    const button = (root.children[2] as FakeEl).children[0] as FakeEl; // New game
    expect(heading.style['transform']).toBe(`scale(${PULSE_MIN})`);
    expect(() => button.listeners.get('click')?.()).not.toThrow(); // no Director yet
    reg.director = {
      state: { stepIndex: 0, completedChapters: [], ending: null, endingsFound: [], settings: {} },
      newGame,
      begin: vi.fn(),
    };
    button.listeners.get('click')?.();
    expect(newGame).toHaveBeenCalledOnce();
    shutdown?.();
    expect(remove).toHaveBeenCalledOnce();
    expect(root.removed).toBe(true);
    expect(button.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });
});

const settings = { textSize: 'normal', reducedMotion: 'system' };
const fresh = { stepIndex: 0, completedChapters: [], ending: null, endingsFound: [], settings };
const mid = { stepIndex: 2, completedChapters: [], ending: null, endingsFound: [], settings };
const done = { stepIndex: 0, completedChapters: ['a'], ending: 'x', endingsFound: [], settings };

type Opts = Record<string, (...a: never[]) => void> & { settings?: unknown };
function setup(initial: unknown, erased = true, onNewTry?: () => void) {
  const dir = {
    state: initial as unknown,
    begin: vi.fn(),
    newGame: vi.fn(),
    eraseSave: vi.fn(() => {
      dir.state = fresh;
      return erased;
    }),
    updateSettings: vi.fn(),
    chapterChoices: vi.fn(() => []),
    replayChapter: vi.fn(() => true),
  };
  const closes: Array<ReturnType<typeof vi.fn>> = [];
  const opened: Opts[] = [];
  const mk = () => (_d: unknown, _h: unknown, o: Opts) => {
    opened.push(o);
    const close = vi.fn();
    closes.push(close);
    return { root: new FakeEl('div'), close };
  };
  const host = new FakeEl('div');
  const ctl = createTitleController({
    doc: fakeDoc,
    host: host as unknown as HTMLElement,
    director: () => dir as never,
    storage: undefined,
    osPrefersReduced: () => false,
    ...(onNewTry ? { onNewTry } : {}),
    panels: {
      confirm: mk(),
      settings: mk(),
      chapters: mk(),
      credits: mk(),
      factBook: mk(),
      explore: mk(),
    } as never,
  });
  const labels = () => ctl.dom.buttons.map((b) => b.textContent);
  const click = (label: string) =>
    (ctl.dom.buttons.find((b) => b.textContent === label) as unknown as FakeEl).listeners.get(
      'click',
    )?.();
  return { dir, ctl, host, opened, closes, labels, click };
}

describe('title save controls', () => {
  it('Continue names the saved chapter; an unknown id keeps the bare label', () => {
    const at5 = { ...mid, chapterId: 'ch05-goldilocks-zone' };
    expect(setup(at5).labels()[0]).toBe('Continue: Chapter 5, The Goldilocks Zone');
    expect(setup({ ...mid, chapterId: 'no-such-chapter' }).labels()[0]).toBe('Continue');
    expect(setup(mid).labels()[0]).toBe('Continue');
  });

  it('with no Director yet, a real saved game in storage shows Continue', () => {
    const save = { ...newSave(), chapterId: 'ch05-goldilocks-zone', stepIndex: 2 };
    const data = new Map<string, string>([[SAVE_KEY, JSON.stringify(save)]]);
    const ctl = createTitleController({
      doc: fakeDoc,
      host: new FakeEl('div') as unknown as HTMLElement,
      director: () => undefined,
      storage: {
        getItem: (k) => data.get(k) ?? null,
        setItem: (k, v) => void data.set(k, v),
        removeItem: (k) => void data.delete(k),
      },
      osPrefersReduced: () => false,
    });
    expect(ctl.dom.buttons[0]?.textContent).toBe('Continue: Chapter 5, The Goldilocks Zone');
    ctl.dispose();
  });

  it('with a store whose getItem throws, Continue is hidden and nothing throws', () => {
    let ctl: ReturnType<typeof createTitleController> | undefined;
    expect(() => {
      ctl = createTitleController({
        doc: fakeDoc,
        host: new FakeEl('div') as unknown as HTMLElement,
        director: () => undefined,
        storage: {
          getItem: () => {
            throw new Error('blocked');
          },
          setItem: () => {},
          removeItem: () => {},
        },
        osPrefersReduced: () => false,
      });
    }).not.toThrow();
    const labels = ctl?.dom.buttons.map((b) => b.textContent);
    expect(labels).not.toContain('Continue');
    expect(labels?.[0]).toBe('New game');
    ctl?.dispose();
  });

  it('orders buttons per save state', () => {
    expect(setup(fresh).labels()).toEqual([
      'New game',
      'Fact book',
      'Explore the universe',
      'Settings',
      'Credits',
    ]);
    expect(setup(mid).labels()).toEqual([
      'Continue',
      'New game',
      'Fact book',
      'Explore the universe',
      'Settings',
      'Credits',
      'Erase save',
    ]);
    expect(setup(done).labels()).toEqual([
      'Continue',
      'New game',
      'Chapters',
      'Fact book',
      'Explore the universe',
      'Settings',
      'Credits',
      'Erase save',
    ]);
  });

  it('asks before New game replaces progress, starts at once without', () => {
    const a = setup(mid);
    a.click('New game');
    expect(a.dir.newGame).not.toHaveBeenCalled();
    expect(a.opened[0]).toMatchObject({
      title: 'Start a new journey?',
      body: 'Your saved place will be replaced.',
    });
    a.opened[0]?.['onYes']?.();
    expect(a.dir.newGame).toHaveBeenCalledOnce();
    const b = setup(fresh);
    b.click('New game');
    expect(b.dir.newGame).toHaveBeenCalledOnce();
  });

  it('a double press runs Continue once and New game once (T-1443)', () => {
    const a = setup(mid);
    a.click(a.labels()[0] as string);
    a.click(a.labels()[0] as string);
    expect(a.dir.begin).toHaveBeenCalledOnce();
    const b = setup(fresh);
    b.click('New game');
    b.click('New game');
    expect(b.dir.newGame).toHaveBeenCalledOnce();
  });

  it('New game still works after answering No (T-1443)', () => {
    const a = setup(mid);
    a.click('New game');
    a.opened[0]?.['onNo']?.();
    a.click('New game');
    a.opened[1]?.['onYes']?.();
    expect(a.dir.newGame).toHaveBeenCalledOnce();
  });

  it('erases after Yes and rebuilds the list', () => {
    const a = setup(mid);
    a.click('Erase save');
    expect(a.dir.eraseSave).not.toHaveBeenCalled();
    a.opened[0]?.['onYes']?.();
    expect(a.dir.eraseSave).toHaveBeenCalledOnce();
    expect(a.labels()).toEqual([
      'New game',
      'Fact book',
      'Explore the universe',
      'Settings',
      'Credits',
    ]);
    expect(a.ctl.dom.status.textContent).toBe('');
  });

  it('shows a status line when erase fails', () => {
    const a = setup(mid, false);
    a.click('Erase save');
    a.opened[0]?.['onYes']?.();
    expect((a.ctl.dom.status as unknown as FakeEl).attrs['role']).toBe('status');
    expect(a.ctl.dom.status.textContent).toBe('Could not erase. Your browser blocked it.');
  });

  it('passes settings patches and chapter picks to the Director', () => {
    const a = setup(done);
    a.click('Settings');
    expect(a.opened[0]?.settings).toBe(settings);
    a.opened[0]?.['onChange']?.({ textSize: 'large' } as never);
    expect(a.dir.updateSettings).toHaveBeenCalledWith({ textSize: 'large' });
    a.click('Chapters');
    a.opened[1]?.['onPick']?.('a' as never);
    expect(a.dir.replayChapter).toHaveBeenCalledWith('a');
  });

  it('a chapter pick then Continue starts only the replay; a failed pick shows the status', () => {
    const a = setup(done);
    a.click('Chapters');
    a.opened[0]?.['onPick']?.('a' as never);
    a.click(a.labels()[0] as string);
    expect(a.dir.replayChapter).toHaveBeenCalledTimes(1);
    expect(a.dir.begin).not.toHaveBeenCalled();
    const b = setup(done);
    b.dir.replayChapter.mockReturnValue(false);
    b.click('Chapters');
    b.opened[0]?.['onPick']?.('a' as never);
    expect(b.ctl.dom.status.textContent).toBe(TITLE_TEXTS.chaptersFailed);
    b.opened[0]?.['onPick']?.('a' as never);
    expect(b.dir.replayChapter).toHaveBeenCalledTimes(2);
  });

  it('a bonus pick then Continue starts only the bonus game', () => {
    const a = setup({ ...fresh, completedChapters: ['a'] });
    const playBonus = vi.fn(() => true);
    (a.dir as unknown as { playBonus: unknown }).playBonus = playBonus;
    a.click('Explore the universe');
    const onPlay = (a.opened[0]?.['bonus'] as unknown as { onPlay(id: string): void }).onPlay;
    onPlay('g1');
    onPlay('g2');
    a.click(a.labels()[0] as string);
    expect(playBonus).toHaveBeenCalledTimes(1);
    expect(a.dir.begin).not.toHaveBeenCalled();
  });

  it('a slider drag previews without persisting; the release saves once', () => {
    const a = setup(done);
    a.click('Settings');
    const onChange = a.opened[0]?.['onChange'] as unknown as (p: unknown, o?: unknown) => void;
    onChange({ volume: 0.3 }, { persist: false });
    onChange({ volume: 0.4 }, { persist: false });
    onChange({ volume: 0.4 });
    expect(a.dir.updateSettings.mock.calls).toEqual([
      [{ volume: 0.3 }, { persist: false }],
      [{ volume: 0.4 }, { persist: false }],
      [{ volume: 0.4 }],
    ]);
  });

  it('opens the credits panel, and dispose closes it', () => {
    const a = setup(fresh);
    a.click('Credits');
    expect(a.opened).toHaveLength(1);
    a.opened[0]?.['onClose']?.();
    a.click('Credits');
    a.ctl.dispose();
    expect(a.closes[1]).toHaveBeenCalledOnce();
    expect(a.closes[0]).not.toHaveBeenCalled();
  });

  it('opens the Fact book with finished chapters only, and dispose closes it', () => {
    const a = setup(fresh);
    a.click('Fact book');
    expect((a.opened[0] as unknown as { groups: unknown[] }).groups).toEqual([]);
    a.opened[0]?.['onClose']?.();
    const b = setup({ ...done, completedChapters: ['ch01-she-said-yes'] });
    b.click('Fact book');
    const groups = (b.opened[0] as unknown as { groups: { id: string }[] }).groups;
    expect(groups.map((g) => g.id)).toEqual(['ch01-she-said-yes']);
    b.ctl.dispose();
    expect(b.closes[0]).toHaveBeenCalledOnce();
  });

  it('opens Explore from its own button, with or without a Director, and dispose closes it', () => {
    const a = setup(fresh);
    a.click('Explore the universe');
    expect(a.opened).toHaveLength(1);
    a.opened[0]?.['onClose']?.();
    a.click('Explore the universe');
    a.ctl.dispose();
    expect(a.closes[1]).toHaveBeenCalledOnce();
    expect(a.closes[0]).not.toHaveBeenCalled();
  });

  it('passes the Fact book groups to the Explore hub as recapGroups when a Director exists', () => {
    const a = setup(fresh);
    a.click('Explore the universe');
    expect(a.opened[0]).toHaveProperty('recapGroups');
    expect(Array.isArray(a.opened[0]?.['recapGroups'])).toBe(true);
  });

  it('lazy open hands recapGroups to the hub', async () => {
    exploreMod.open.mockClear();
    exploreMod.open.mockReturnValueOnce({ root: {}, close: vi.fn() });
    const recapGroups = [] as never[];
    openExploreLazy(fakeDoc, new FakeEl('div') as never, { onClose: vi.fn(), recapGroups });
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open.mock.calls[0]?.[2]).toMatchObject({ recapGroups });
  });

  it('hands the Explore button to the hub so focus can return to it', () => {
    const a = setup(fresh);
    a.click('Explore the universe');
    const btn = a.ctl.dom.buttons.find((b) => b.textContent === 'Explore the universe');
    expect(a.opened[0]?.['returnFocus']).toBe(btn);
  });

  it('clicking Explore twice before the import resolves opens one hub', async () => {
    exploreMod.open.mockClear();
    exploreMod.open.mockReturnValue({ root: {}, close: vi.fn() });
    const ctl = createTitleController({
      doc: fakeDoc,
      host: new FakeEl('div') as unknown as HTMLElement,
      director: () => undefined,
      storage: undefined,
      osPrefersReduced: () => false,
    });
    const b = ctl.dom.buttons.find(
      (x) => x.textContent === 'Explore the universe',
    ) as unknown as FakeEl;
    b.listeners.get('click')?.();
    b.listeners.get('click')?.();
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open).toHaveBeenCalledOnce();
    ctl.dispose();
    exploreMod.open.mockReset();
  });

  it('loads the Explore hub only on click, and a close before it arrives opens nothing', async () => {
    const before = exploreMod.loaded;
    exploreMod.open.mockClear();
    const onClose = vi.fn();
    const early = openExploreLazy(fakeDoc, new FakeEl('div') as never, { onClose });
    early.close();
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.loaded - before).toBeLessThanOrEqual(1);
    expect(exploreMod.open).not.toHaveBeenCalled();
    const close = vi.fn();
    exploreMod.open.mockReturnValueOnce({ root: {}, close });
    const live = openExploreLazy(fakeDoc, new FakeEl('div') as never, { onClose });
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open).toHaveBeenCalledOnce();
    live.close();
    live.close();
    expect(close).toHaveBeenCalledOnce();
  });

  it('opens the Fact book through a lazy import, and a close before it arrives opens nothing', async () => {
    factMod.open.mockClear();
    const onClose = vi.fn();
    const host = new FakeEl('div') as never;
    const early = openFactBookLazy(fakeDoc, host, { groups: [], onClose });
    expect(factMod.open).not.toHaveBeenCalled();
    early.close();
    await new Promise((r) => setTimeout(r, 0));
    expect(factMod.open).not.toHaveBeenCalled();
    const close = vi.fn();
    factMod.open.mockReturnValueOnce({ root: {}, close });
    const live = openFactBookLazy(fakeDoc, host, { groups: [], onClose });
    await new Promise((r) => setTimeout(r, 0));
    expect(factMod.open).toHaveBeenCalledOnce();
    live.close();
    expect(close).toHaveBeenCalledOnce();
  });

  it('does not open an empty Fact book when there is no Director', () => {
    const opened: unknown[] = [];
    const ctl = createTitleController({
      doc: fakeDoc,
      host: new FakeEl('div') as unknown as HTMLElement,
      director: () => undefined,
      storage: undefined,
      osPrefersReduced: () => false,
      panels: {
        confirm: vi.fn(),
        settings: vi.fn(),
        chapters: vi.fn(),
        credits: vi.fn(),
        explore: vi.fn(),
        factBook: ((_d: unknown, _h: unknown, o: unknown) => {
          opened.push(o);
          return { root: new FakeEl('div'), close: vi.fn() };
        }) as never,
      },
    });
    const b = ctl.dom.buttons.find((x) => x.textContent === 'Fact book') as unknown as FakeEl;
    b.listeners.get('click')?.();
    expect(opened).toHaveLength(0);
  });

  it('restarting twice leaves one Credits button and no listeners behind', () => {
    const host = new FakeEl('div');
    const ctls = [0, 1, 2].map(() => {
      const c = createTitleController({
        doc: fakeDoc,
        host: host as unknown as HTMLElement,
        director: () => undefined,
        storage: undefined,
        osPrefersReduced: () => false,
      });
      return c;
    });
    for (const c of ctls.slice(0, 2)) c.dispose();
    const live = host.children.filter((r) => !r.removed);
    expect(live).toHaveLength(1);
    const labels = ((live[0]?.children[2] as FakeEl).children as FakeEl[]).map(
      (b) => b.textContent,
    );
    expect(labels.filter((l) => l === 'Credits')).toHaveLength(1);
    for (const c of ctls.slice(0, 2)) {
      expect(c.dom.buttons.every((b) => (b as unknown as FakeEl).listeners.size === 0)).toBe(true);
    }
  });

  it('closes an open dialog and removes the DOM on dispose', () => {
    const a = setup(mid);
    a.click('Erase save');
    a.ctl.dispose();
    expect(a.closes[0]).toHaveBeenCalledOnce();
    expect((a.ctl.dom.root as unknown as FakeEl).removed).toBe(true);
    expect((a.ctl.dom.buttons[0] as unknown as FakeEl).listeners.size).toBe(0);
  });
});

describe('title section on the ui root', () => {
  it('mounts in the ui root, and restarting twice leaves one section', () => {
    const host = new FakeEl('div');
    const root = new FakeEl('div');
    const make = () =>
      createTitleController({
        doc: fakeDoc,
        host: host as unknown as HTMLElement,
        uiRoot: root as unknown as HTMLElement,
        director: () => undefined,
        storage: undefined,
        osPrefersReduced: () => false,
      });
    let ctl = make();
    expect(host.children).toHaveLength(0);
    expect(root.children).toEqual([ctl.dom.root]);
    expect((ctl.dom.root as unknown as FakeEl).style['pointerEvents']).toBe('auto');
    for (let i = 0; i < 2; i++) {
      ctl.dispose();
      root.children = root.children.filter((c) => !c.removed);
      ctl = make();
    }
    expect(root.children.filter((c) => !c.removed)).toHaveLength(1);
  });
});

describe('live reduced motion', () => {
  it('reaches the stage and the pulse from the OS watcher and from settings, then cleans up', () => {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    let osListener: ((e: { matches: boolean }) => void) | undefined;
    const removeListener = vi.fn();
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: (_n: string, f: typeof osListener) => (osListener = f),
        removeEventListener: removeListener,
      }),
      localStorage: { getItem: () => null },
    });
    const pulseRemove = vi.fn();
    const addCounter = vi.fn(() => ({ remove: pulseRemove }));
    const dir = {
      state: {
        stepIndex: 0,
        completedChapters: [],
        ending: null,
        endingsFound: [],
        settings: { reducedMotion: false },
      },
    };
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      create(): void;
      teardown(): void;
    };
    let shutdown: (() => void) | undefined;
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: {
        get: (k: string) => (k === 'director' ? dir : undefined),
        events: new CtxEmitter(),
      },
      tweens: { addCounter },
      scale: { width: 1, height: 1 },
      cameras: { main: { setBackgroundColor: () => {} } },
      add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
      events: {
        once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
        off: () => {},
      },
    });
    scene.create();
    const setReducedMotion = vi.fn();
    scene['stage'] = { setReducedMotion };
    expect(addCounter).toHaveBeenCalledTimes(1);

    osListener?.({ matches: true });
    expect(setReducedMotion).toHaveBeenLastCalledWith(true);
    expect(pulseRemove).toHaveBeenCalledOnce();
    expect(addCounter).toHaveBeenCalledTimes(1); // no pulse while reduced

    osListener?.({ matches: false });
    expect(setReducedMotion).toHaveBeenLastCalledWith(false);
    expect(addCounter).toHaveBeenCalledTimes(2);

    dir.state.settings.reducedMotion = true; // the settings panel changed it
    (scene['refreshReducedMotion'] as () => void).call(scene);
    expect(setReducedMotion).toHaveBeenLastCalledWith(true);

    shutdown?.();
    expect(removeListener).toHaveBeenCalledOnce();
    expect(scene['stage']).toBeUndefined();
    vi.unstubAllGlobals();
  });

  it('tells the scene after a settings patch', () => {
    const changed = vi.fn();
    const dir = { state: mid, updateSettings: vi.fn(), chapterChoices: () => [] };
    let opts: Opts | undefined;
    const ctl = createTitleController({
      doc: fakeDoc,
      host: new FakeEl('div') as unknown as HTMLElement,
      director: () => dir as never,
      storage: undefined,
      osPrefersReduced: () => false,
      onSettingsChange: changed,
      panels: {
        settings: (_d: unknown, _h: unknown, o: Opts) => ((opts = o), { close() {} }),
      } as never,
    });
    (ctl.dom.buttons.find((b) => b.textContent === 'Settings') as unknown as FakeEl).listeners.get(
      'click',
    )?.();
    opts?.['onChange']?.({ reducedMotion: true } as never);
    expect(changed).toHaveBeenCalledOnce();
  });
});

describe('TitleScene reopen and bonus', () => {
  function boot(reg: Record<string, unknown>) {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      init(d?: { reopen?: 'explore' }): void;
      create(): void;
    };
    const timers: Array<{ fn: () => void; remove: ReturnType<typeof vi.fn> }> = [];
    let shutdown: (() => void) | undefined;
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: { get: () => reg['director'], events: new CtxEmitter() },
      tweens: { addCounter: () => ({ remove() {} }) },
      time: {
        delayedCall: (_ms: number, fn: () => void) => {
          const t = { fn, remove: vi.fn() };
          timers.push(t);
          return t;
        },
      },
      scale: { width: 1, height: 1 },
      cameras: { main: { setBackgroundColor: () => {} } },
      add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
      events: {
        once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
        off: () => {},
      },
    });
    return { scene, timers, parent, shutdown: () => shutdown?.() };
  }
  const director = (playBonus = vi.fn()) => ({
    state: { stepIndex: 0, completedChapters: ['a'], ending: null, endingsFound: [], settings: {} },
    begin: vi.fn(),
    newGame: vi.fn(),
    playBonus,
  });

  it('opens Explore once after create when started with reopen, and not on a plain start', async () => {
    exploreMod.open.mockReset();
    exploreMod.open.mockReturnValue({ root: {}, close: vi.fn() });
    const a = boot({ director: director() });
    a.scene.init({ reopen: 'explore' });
    a.scene.create();
    expect(a.timers).toHaveLength(1);
    a.timers[0]?.fn();
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open).toHaveBeenCalledOnce();
    a.shutdown();
    // the reused instance restarts plainly: reopen is reset
    a.scene.init();
    a.scene.create();
    expect(a.timers).toHaveLength(1);
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('sets the ending notice after a delay, only when started with it, and cancels on shutdown', () => {
    type Dom = { status: { textContent: string } };
    const a = boot({ director: director() });
    const dom = (): Dom => (a.scene as unknown as { controller: { dom: Dom } }).controller.dom;
    const line = 'Your ending could not load just now. Press Continue to try again.';
    (a.scene as unknown as { init(d?: object): void }).init({ notice: 'ending-unavailable' });
    a.scene.create();
    const d = dom();
    expect(a.timers).toHaveLength(1);
    expect(d.status.textContent).not.toBe(line); // region is in the DOM, still empty
    a.timers[0]?.fn();
    expect(d.status.textContent).toBe(line);
    a.shutdown();
    expect(a.timers[0]?.remove).toHaveBeenCalledOnce();
    expect(d.status.textContent).toBe('');
    a.scene.init();
    a.scene.create();
    expect(a.timers).toHaveLength(1); // no notice timer on a plain start
    expect(dom().status.textContent).toBe('');
    a.shutdown();
    vi.unstubAllGlobals();
  });

  it('a new try cancels a pending ending notice, and teardown does so across two restarts', () => {
    type Dom = { status: { textContent: string }; buttons: FakeEl[] };
    const a = boot({ director: director() });
    const dom = (): Dom => (a.scene as unknown as { controller: { dom: Dom } }).controller.dom;
    const init = a.scene as unknown as { init(d?: object): void };
    factMod.open.mockReset();
    factMod.open.mockReturnValue({ root: {}, close: vi.fn() });
    init.init({ notice: 'ending-unavailable' });
    a.scene.create();
    dom()
      .buttons.find((b) => b.textContent === 'Fact book')
      ?.listeners.get('click')?.();
    expect(a.timers[0]?.remove).toHaveBeenCalledOnce();
    a.shutdown();
    for (const i of [1, 2]) {
      init.init({ notice: 'ending-unavailable' });
      a.scene.create();
      const d = dom();
      a.shutdown();
      expect(a.timers[i]?.remove).toHaveBeenCalledOnce();
      expect(d.status.textContent).toBe('');
    }
    expect(a.timers).toHaveLength(3);
    expect(a.timers[0]?.remove).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('shutdown cancels a pending reopen and closes nothing left open', async () => {
    exploreMod.open.mockReset();
    const a = boot({ director: director() });
    a.scene.init({ reopen: 'explore' });
    a.scene.create();
    a.shutdown();
    expect(a.timers[0]?.remove).toHaveBeenCalledOnce();
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('passes bonus state to Explore; onPlay closes the hub, then plays the bonus game', () => {
    const playBonus = vi.fn();
    const a = setup({ ...fresh, completedChapters: ['a', 'b'] });
    (a.dir as unknown as { playBonus: unknown }).playBonus = playBonus;
    a.click('Explore the universe');
    const bonus = a.opened[0]?.['bonus'] as unknown as {
      completed: string[];
      onPlay(id: string): void;
    };
    expect(bonus.completed).toEqual(['a', 'b']);
    bonus.onPlay('g1');
    expect(a.closes[0]).toHaveBeenCalledOnce();
    expect(playBonus).toHaveBeenCalledWith('g1');
  });

  it('when playBonus returns false the status says so and focus returns to the opener', () => {
    for (const [ok, expectMsg] of [
      [false, true],
      [true, false],
    ] as const) {
      const playBonus = vi.fn(() => ok);
      const a = setup({ ...fresh, completedChapters: ['a'] });
      (a.dir as unknown as { playBonus: unknown }).playBonus = playBonus;
      a.click('Explore the universe');
      const btn = a.ctl.dom.buttons.find((b) => b.textContent === 'Explore the universe');
      expect(btn).toBeDefined();
      const focus = vi.spyOn(btn as { focus(): void }, 'focus');
      (a.opened[0]?.['bonus'] as unknown as { onPlay(id: string): void }).onPlay('g1');
      expect(a.closes[0]).toHaveBeenCalledOnce();
      if (expectMsg) {
        expect(a.ctl.dom.status.textContent).toBe(TITLE_TEXTS.bonusFailed);
        expect(focus).toHaveBeenCalledOnce();
      } else {
        expect(a.ctl.dom.status.textContent).not.toBe(TITLE_TEXTS.bonusFailed);
        expect(focus).not.toHaveBeenCalled();
      }
    }
  });

  it('passes the completed chapter ids to Explore as friendsCompleted (empty when none)', () => {
    const a = setup({ ...fresh, completedChapters: ['a', 'b'] });
    a.click('Explore the universe');
    expect(a.opened[0]?.['friendsCompleted']).toEqual(['a', 'b']);
    const b = setup({ ...fresh, completedChapters: [] });
    b.click('Explore the universe');
    expect(b.opened[0]?.['friendsCompleted']).toEqual([]);
  });

  it('openExploreLazy hands friendsCompleted on to the hub', async () => {
    exploreMod.open.mockReset();
    exploreMod.open.mockReturnValueOnce({ root: {}, close: vi.fn() });
    const friendsCompleted = ['a'];
    openExploreLazy(fakeDoc, new FakeEl('div') as never, {
      onClose: vi.fn(),
      friendsCompleted: friendsCompleted as never,
    });
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open.mock.calls[0]?.[2]).toMatchObject({ friendsCompleted });
  });

  it('openExploreLazy hands bonus to the hub', async () => {
    exploreMod.open.mockReset();
    exploreMod.open.mockReturnValueOnce({ root: {}, close: vi.fn() });
    const bonus = { completed: [], onPlay: vi.fn() };
    openExploreLazy(fakeDoc, new FakeEl('div') as never, { onClose: vi.fn(), bonus });
    await new Promise((r) => setTimeout(r, 0));
    expect(exploreMod.open.mock.calls[0]?.[2]).toMatchObject({ bonus });
  });
});

describe('TitleScene backdrop races', () => {
  function makeScene(getContext: () => unknown = () => ({})) {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const scene = new TitleScene() as unknown as {
      init(): void;
      create(): void;
      [k: string]: unknown;
    };
    let shutdown: (() => void) | undefined;
    scene['game'] = { canvas: { parentElement: parent } };
    scene['registry'] = { get: () => undefined, events: new CtxEmitter() };
    scene['tweens'] = { addCounter: () => ({ remove: () => {} }) };
    scene['scale'] = { width: 100, height: 100 };
    scene['cameras'] = { main: { setBackgroundColor: () => {} } };
    scene['add'] = { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) };
    scene['events'] = {
      once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
      off: () => {},
    };
    const restart = (): void => {
      shutdown?.();
      scene.init();
      scene.create();
    };
    scene.init();
    return { scene, restart };
  }
  const flush = async (): Promise<void> => {
    for (let i = 0; i < 5; i++) await Promise.resolve();
  };

  it('builds one stage when a restart lands during the pending host promise', async () => {
    hostMock.stages.length = 0;
    const mountForScene = vi.fn();
    const resolvers: Array<(h: unknown) => void> = [];
    hostMock.getThreeHost.mockImplementation(() => new Promise((res) => resolvers.push(res)));
    const { scene, restart } = makeScene();
    scene.create();
    restart();
    expect(resolvers).toHaveLength(2);
    const onContextChange = () => () => {};
    for (const r of resolvers) r({ three: {}, mountForScene, unmount: vi.fn(), onContextChange });
    await flush();
    expect(hostMock.stages).toHaveLength(1);
    expect(mountForScene).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('releases the context it made to ask about WebGL2, and asks once per page', async () => {
    hostMock.stages.length = 0;
    const mountForScene = vi.fn();
    hostMock.getThreeHost.mockResolvedValue({
      three: {},
      mountForScene,
      unmount: vi.fn(),
      onContextChange: () => () => {},
    });
    const loseContext = vi.fn();
    const getContext = vi.fn(() => ({ getExtension: () => ({ loseContext }) }));
    const { scene, restart } = makeScene(getContext);
    scene.create();
    await flush();
    restart();
    await flush();
    expect(mountForScene).toHaveBeenCalledTimes(2);
    expect(getContext).toHaveBeenCalledOnce();
    expect(loseContext).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('disposes the stage when mountForScene throws', async () => {
    hostMock.stages.length = 0;
    hostMock.getThreeHost.mockResolvedValue({
      three: {},
      unmount: vi.fn(),
      mountForScene: () => {
        throw new Error('mount failed');
      },
    });
    const { scene } = makeScene();
    scene.create();
    await flush();
    expect(hostMock.stages).toHaveLength(1);
    expect(hostMock.stages[0]?.dispose).toHaveBeenCalledOnce();
    expect(scene['stage']).toBeUndefined();
    vi.unstubAllGlobals();
  });
});

describe('title backdrop with the 3D context lost (T-1977)', () => {
  /** A Title whose WebGL2 question says yes, on a shared host that may have lost its context. */
  function boot(lost: boolean, highContrast = false, reducedMotion = false) {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => ({}) } : new FakeEl(t)),
      body: new FakeEl('body'),
      documentElement: {
        getAttribute: (k: string) => (k === 'data-high-contrast' ? String(highContrast) : null),
      },
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: reducedMotion,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const listeners = new Set<(lost: boolean) => void>();
    const host = {
      three: {},
      isContextLost: lost,
      mountForScene: vi.fn(),
      unmount: vi.fn(),
      onContextChange: (fn: (lost: boolean) => void) => {
        listeners.add(fn);
        return () => void listeners.delete(fn);
      },
    };
    hostMock.stages.length = 0;
    hostMock.getThreeHost.mockResolvedValue(host);
    const starLayers: Array<{ alpha: number; destroy: ReturnType<typeof vi.fn> }> = [];
    const paint = vi.fn<(colour?: number | object) => void>();
    const timers: Array<{ ms: number; fn: () => void; remove: ReturnType<typeof vi.fn> }> = [];
    type Counter = {
      from: number;
      to: number;
      duration: number;
      onUpdate: (tween: { getValue(): number }) => void;
    };
    const counters: Array<Counter & { remove: ReturnType<typeof vi.fn> }> = [];
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      init(): void;
      create(): void;
    };
    const events = new CtxEmitter();
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: { get: () => undefined, events: new CtxEmitter() },
      tweens: {
        addCounter: (config: Counter) => {
          const counter = { ...config, remove: vi.fn() };
          counters.push(counter);
          return counter;
        },
      },
      time: {
        delayedCall: (ms: number, fn: () => void) => {
          const timer = { ms, fn, remove: vi.fn() };
          timers.push(timer);
          return timer;
        },
      },
      scale: { width: 100, height: 100 },
      cameras: { main: { setBackgroundColor: paint } },
      add: {
        graphics: () => {
          const g = {
            alpha: 1,
            setAlpha(a: number) {
              this.alpha = a;
            },
            fillStyle() {},
            fillCircle() {},
            destroy: vi.fn(),
          };
          starLayers.push(g);
          return g;
        },
      },
      events,
    });
    const start = async (): Promise<void> => {
      scene.init();
      scene.create();
      for (let i = 0; i < 5; i++) await Promise.resolve();
    };
    const change = (now: boolean): void => {
      host.isContextLost = now;
      for (const fn of [...listeners]) fn(now);
    };
    /** The star fades (the title pulse is a counter too, but never starts at 0). */
    const fades = () => counters.filter((c) => c.from === 0);
    /** Runs every wait that was not cancelled, once. */
    const wait = (): void => {
      for (const t of timers.splice(0)) if (t.remove.mock.calls.length === 0) t.fn();
    };
    const fadeTo = (value: number): void =>
      fades()
        .at(-1)
        ?.onUpdate({ getValue: () => value });
    return {
      host,
      scene,
      listeners,
      events,
      starLayers,
      paint,
      timers,
      fades,
      wait,
      fadeTo,
      start,
      change,
      shutdown: () => events.emit('shutdown'),
    };
  }

  it('shows the star field, with the planet mounted for later', async () => {
    const t = boot(true);
    await t.start();
    expect(t.starLayers).toHaveLength(1);
    expect(t.paint).toHaveBeenLastCalledWith(0x0b0e2a);
    expect(t.host.mountForScene).toHaveBeenCalledOnce();
    expect(hostMock.stages[0]?.dispose).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps the star field black in high contrast', async () => {
    const t = boot(true, true);
    await t.start();
    expect(t.paint).toHaveBeenLastCalledWith(0x000000);
    vi.unstubAllGlobals();
  });

  it('uncovers the planet when the context is back', async () => {
    const t = boot(true);
    await t.start();
    t.change(false);
    expect(t.starLayers[0]?.destroy).toHaveBeenCalledOnce();
    // No argument is Phaser's see-through camera, so the 3D canvas behind shows again.
    expect(t.paint.mock.lastCall).toEqual([]);
    expect(t.listeners.size).toBe(1); // still watching, for another loss
    vi.unstubAllGlobals();
  });

  it('leaves nothing behind on shutdown while still lost, across restarts', async () => {
    const t = boot(true);
    await t.start();
    t.shutdown();
    expect(t.listeners.size).toBe(0);
    expect(t.starLayers[0]?.destroy).toHaveBeenCalledOnce();
    await t.start();
    expect(t.listeners.size).toBe(1);
    expect(t.starLayers).toHaveLength(2);
    t.shutdown();
    expect(t.listeners.size).toBe(0);
    expect(t.starLayers[1]?.destroy).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('hands the planet the box of its words, and nothing once the title is gone (T-1960)', async () => {
    const t = boot(false);
    await t.start();
    /** Puts the newest title section, its heading and its preview line on the page. */
    const place = (move: number): void => {
      const parent = (t.scene['game'] as { canvas: { parentElement: FakeEl } }).canvas
        .parentElement;
      const section = parent.children.at(-1)!;
      const put = (el: FakeEl, top: number, height: number): void => {
        Object.assign(el, {
          getBoundingClientRect: () => ({ top, height, bottom: top + height }),
        });
      };
      put(section, 10, 720);
      Object.assign(section, { isConnected: true });
      put(
        section.children.find((c) => c.tag === 'h1')!,
        200 + move,
        90,
      );
      put(
        section.children.find((c) => c.textContent === PREVIEW_LABEL_TEXT)!,
        310 + move,
        25,
      );
    };
    const box = (move: number) => ({
      screenTop: 10,
      screenHeight: 720,
      top: 200 + move,
      bottom: 335 + move,
    });
    const words = hostMock.stages[0]!.options.words!;
    place(0);
    expect(words()).toEqual(box(0));
    place(-60); // the words moved: the next ask sees it
    expect(words()).toEqual(box(-60));
    t.change(true); // a lost and restored 3D context keeps the stage, and so the words
    t.change(false);
    expect(hostMock.stages).toHaveLength(1);
    expect(words()).toEqual(box(-60));
    t.shutdown();
    expect(words()).toBeNull();
    await t.start(); // a restart: the new stage reads the new title
    place(5);
    expect(hostMock.stages[1]!.options.words!()).toEqual(box(5));
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('tells the planet where Tachyon may float, and nothing once the title is gone (T-2117)', async () => {
    const t = boot(false);
    const box = (left: number, top: number, right: number, bottom: number) => ({
      left,
      top,
      right,
      bottom,
    });
    const put = (el: object, left: number, top: number, width: number, height: number): void => {
      const rect = { ...box(left, top, left + width, top + height), width, height };
      Object.assign(el, { getBoundingClientRect: () => rect });
    };
    const link = {};
    put(link, 1200, 700, 70, 20);
    Object.assign(document, {
      getElementById: (id: string) => (id === 'privacy-link' ? link : null),
    });
    await t.start();
    const parent = (t.scene['game'] as { canvas: { parentElement: FakeEl } }).canvas.parentElement;
    const section = parent.children.at(-1)!;
    put(section, 0, 10, 1280, 720);
    Object.assign(section, { isConnected: true, clientTop: 40 });
    const heading = section.children.find((c) => c.tag === 'h1')!;
    // Drawn small by the pulse; its full size is 900 x 90 about the same middle.
    put(heading, 325, 268.5, 630, 63);
    Object.assign(heading, { offsetWidth: 900, offsetHeight: 90 });
    put(
      section.children.find((c) => c.textContent === PREVIEW_LABEL_TEXT)!,
      560,
      360,
      160,
      25,
    );
    const list = section.children.find((c) => c.attrs['data-title-buttons'] !== undefined)!;
    list.children.forEach((button, i) => put(button, 60 + i * 150, 420, 140, 50));
    put(
      section.children.find((c) => c.attrs['role'] === 'status')!,
      640,
      490,
      0,
      0,
    );

    const sky = hostMock.stages[0]!.options.tachyon!;
    expect(sky()).toEqual({
      screen: box(0, 10, 1280, 730),
      ceiling: 50, // under the caption's line
      taken: [
        box(190, 255, 1090, 345),
        box(560, 360, 720, 385),
        ...list.children.map((_, i) => box(60 + i * 150, 420, 200 + i * 150, 470)),
        box(640, 490, 640, 490),
        box(1200, 700, 1270, 720),
      ],
    });
    expect(list.children.length).toBeGreaterThan(1);
    t.shutdown();
    expect(sky()).toBeNull();
    vi.unstubAllGlobals();
  });

  it('ends the box under the name once the preview line is in the corner (T-2038)', async () => {
    const t = boot(false);
    await t.start();
    const parent = (t.scene['game'] as { canvas: { parentElement: FakeEl } }).canvas.parentElement;
    const section = parent.children.at(-1)!;
    const put = (el: FakeEl, left: number, top: number, width: number, height: number): void => {
      const rect = { left, top, width, height, right: left + width, bottom: top + height };
      Object.assign(el, { getBoundingClientRect: () => rect });
    };
    const heading = section.children.find((c) => c.tag === 'h1')!;
    const preview = section.children.find((c) => c.textContent === PREVIEW_LABEL_TEXT)!;
    put(section, 0, 0, 480, 270);
    Object.assign(section, { isConnected: true });
    put(heading, 24, 40, 432, 40);
    const words = hostMock.stages[0]!.options.words!;
    const box = (bottom: number) => ({ screenTop: 0, screenHeight: 270, top: 40, bottom });

    put(preview, 130, 84, 220, 40); // in the column, centred under the name
    expect(words()).toEqual(box(124));
    put(preview, 8, 218, 220, 44); // fixed at the bottom left, its right end near the middle
    expect(words()).toEqual(box(80));
    put(preview, 8, 218, 250, 44); // so wide that it passes the middle: still in the corner
    expect(words()).toEqual(box(80));
    put(preview, 130.4, 84, 220, 40); // back in the column, give or take part of a pixel
    expect(words()).toEqual(box(124));
    t.shutdown();
    vi.unstubAllGlobals();
  });

  it('draws no star field while the context is fine', async () => {
    const t = boot(false);
    await t.start();
    expect(t.host.mountForScene).toHaveBeenCalledOnce();
    expect(t.starLayers).toHaveLength(0);
    expect(t.paint).not.toHaveBeenCalled();
    expect(t.listeners.size).toBe(1); // watching, in case it is lost later
    vi.unstubAllGlobals();
  });

  it('fades the star field in after the context stays lost while open (T-2013)', async () => {
    const t = boot(false);
    await t.start();
    t.change(true);
    expect(t.timers.map((timer) => timer.ms)).toEqual([CONTEXT_LOSS_FALLBACK_MS]);
    expect(t.starLayers).toHaveLength(0);
    expect(t.paint).not.toHaveBeenCalled();

    t.wait();
    expect(t.starLayers).toHaveLength(1);
    expect(t.starLayers[0]?.alpha).toBe(0); // never cut in
    expect(t.paint).toHaveBeenLastCalledWith({ r: 11, g: 14, b: 42, a: 0 });
    expect(t.fades().map((f) => [f.from, f.to, f.duration])).toEqual([[0, 1, 800]]);
    t.fadeTo(0.5);
    expect(t.starLayers[0]?.alpha).toBe(0.5);
    expect(t.paint).toHaveBeenLastCalledWith({ r: 11, g: 14, b: 42, a: 128 });
    t.fadeTo(1);
    expect(t.starLayers[0]?.alpha).toBe(1);
    expect(t.paint).toHaveBeenLastCalledWith(0x0b0e2a);
    expect(t.host.unmount).not.toHaveBeenCalled(); // the planet waits behind
    vi.unstubAllGlobals();
  });

  it('spreads the stand-in stars over the 1280x720 world on a 2560x1440 scale', async () => {
    const t = boot(true);
    const dots: number[][] = [];
    t.scene['scale'] = { width: 2560, height: 1440 };
    t.scene['add'] = {
      graphics: () => ({
        setAlpha() {},
        fillStyle() {},
        fillCircle: (x: number, y: number) => void dots.push([x, y]),
        destroy() {},
      }),
    };
    await t.start();
    expect(dots).toEqual(starField(dots.length).map((s) => [s.x * 1280, s.y * 720]));
    expect(dots.length).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });

  it('draws nothing for a loss that is over before the wait ends', async () => {
    const t = boot(false);
    await t.start();
    t.change(true);
    t.change(false);
    t.wait();
    expect(t.starLayers).toHaveLength(0);
    expect(t.paint).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it('keeps one watcher and one star picture over several losses, after either start', async () => {
    for (const openedLost of [false, true]) {
      const t = boot(openedLost);
      await t.start();
      if (openedLost) t.change(false);
      for (let loss = 0; loss < 2; loss++) {
        const before = t.starLayers.length;
        t.change(true);
        t.change(true); // a repeat starts no second wait
        expect(t.timers).toHaveLength(1);
        t.wait();
        t.change(true); // and draws no second picture
        t.wait();
        expect(t.starLayers).toHaveLength(before + 1);
        t.change(false);
        expect(t.fades().at(-1)?.remove).toHaveBeenCalledOnce();
        expect(t.starLayers.at(-1)?.destroy).toHaveBeenCalledOnce();
        expect(t.paint.mock.lastCall).toEqual([]);
        expect(t.listeners.size).toBe(1);
      }
      vi.unstubAllGlobals();
    }
  });

  it('fades faster with reduced motion', async () => {
    const t = boot(false, false, true);
    await t.start();
    t.change(true);
    t.wait();
    expect(t.fades().map((f) => f.duration)).toEqual([300]);
    vi.unstubAllGlobals();
  });

  it('fades to black in high contrast', async () => {
    const t = boot(false, true);
    await t.start();
    t.change(true);
    t.wait();
    t.fadeTo(0.5);
    expect(t.paint).toHaveBeenLastCalledWith({ r: 0, g: 0, b: 0, a: 128 });
    t.fadeTo(1);
    expect(t.paint).toHaveBeenLastCalledWith(0x000000);
    vi.unstubAllGlobals();
  });

  it('leaves no wait, fade, listener or picture on shutdown, whenever it comes', async () => {
    const waiting = boot(false);
    await waiting.start();
    waiting.change(true);
    const [timer] = waiting.timers;
    waiting.shutdown();
    expect(timer?.remove).toHaveBeenCalledOnce();
    expect(waiting.listeners.size).toBe(0);
    vi.unstubAllGlobals();

    const fading = boot(false);
    await fading.start();
    fading.change(true);
    fading.wait();
    fading.fadeTo(0.5);
    fading.shutdown();
    expect(fading.fades()[0]?.remove).toHaveBeenCalledOnce();
    expect(fading.starLayers[0]?.destroy).toHaveBeenCalledOnce();
    expect(fading.listeners.size).toBe(0);
    vi.unstubAllGlobals();

    const restored = boot(false);
    await restored.start();
    restored.change(true);
    restored.wait();
    restored.change(false);
    restored.shutdown();
    expect(restored.fades()[0]?.remove).toHaveBeenCalledOnce();
    expect(restored.starLayers[0]?.destroy).toHaveBeenCalledOnce();
    expect(restored.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });

  /** How many teardown listeners the scene holds. */
  const held = (t: ReturnType<typeof boot>): number[] => [
    t.events.listenerCount('shutdown'),
    t.events.listenerCount('destroy'),
  ];

  it('restarts cleanly during the wait for the stars', async () => {
    const t = boot(false);
    await t.start();
    t.change(true);
    const [first] = t.timers;
    t.shutdown();
    expect(first?.remove).toHaveBeenCalledOnce();
    expect(held(t)).toEqual([0, 0]);
    expect(t.listeners.size).toBe(0);

    t.change(false);
    await t.start();
    expect(held(t)).toEqual([1, 1]);
    t.change(true); // the cancelled wait does not block a new one
    t.wait();
    expect(t.starLayers).toHaveLength(1);
    expect(t.fades()).toHaveLength(1);
    expect(t.listeners.size).toBe(1);
    t.shutdown();
    expect(held(t)).toEqual([0, 0]);
    vi.unstubAllGlobals();
  });

  it('restarts cleanly during the star fade', async () => {
    const t = boot(false);
    await t.start();
    t.change(true);
    t.wait();
    t.fadeTo(0.5);
    t.shutdown();
    expect(t.fades()[0]?.remove).toHaveBeenCalledOnce();
    expect(t.starLayers[0]?.destroy).toHaveBeenCalledOnce();
    expect(held(t)).toEqual([0, 0]);

    await t.start(); // still lost: the stars are there at once, with no fade
    expect(held(t)).toEqual([1, 1]);
    expect(t.starLayers).toHaveLength(2);
    expect(t.starLayers[1]?.alpha).toBe(1);
    expect(t.timers).toHaveLength(0);
    expect(t.fades()).toHaveLength(1);
    expect(t.listeners.size).toBe(1);
    t.shutdown();
    expect(t.starLayers[1]?.destroy).toHaveBeenCalledOnce();
    expect(t.listeners.size).toBe(0);
    vi.unstubAllGlobals();
  });

  it('drops the context watch and the stars even when the unmount throws (T-2018)', async () => {
    const t = boot(true);
    await t.start();
    t.host.unmount.mockImplementation(() => {
      throw new Error('unmount failed');
    });
    expect(() => t.shutdown()).toThrow('unmount failed');
    expect(t.listeners.size).toBe(0);
    expect(t.starLayers[0]?.destroy).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('takes the planet off the host when drawing the stars throws', async () => {
    const t = boot(true);
    const add = t.scene['add'] as { graphics: () => unknown };
    const graphics = add.graphics;
    add.graphics = () => {
      add.graphics = graphics;
      throw new Error('no graphics');
    };
    await t.start();
    expect(t.host.unmount).toHaveBeenCalledExactlyOnceWith(hostMock.stages[0]);
    expect(t.scene['stage']).toBeUndefined();
    expect(t.listeners.size).toBe(0); // nothing left to make the camera see-through
    expect(t.starLayers).toHaveLength(1); // the plain star field instead
    vi.unstubAllGlobals();
  });
});

describe('early preview label', () => {
  it('is DOM text on the title section, scales with the text size, and goes with the DOM', () => {
    const root = new FakeEl('div');
    const ctl = createTitleController({
      doc: fakeDoc,
      host: root as unknown as HTMLElement,
      director: () => undefined,
      storage: undefined,
      osPrefersReduced: () => false,
    });
    const section = ctl.dom.root as unknown as FakeEl;
    const label = section.children.find((c) => c.textContent === PREVIEW_LABEL_TEXT);
    expect(label?.tag).toBe('p');
    expect(label?.style['fontSize']).toContain('var(--ui-scale');
    expect(PREVIEW_LABEL_TEXT).toBe('Early preview');
    ctl.dispose();
    expect(section.removed).toBe(true);
  });
});

describe('title focus moves', () => {
  /** Records the receiver of every focus() call on any fake element. */
  function trackFocus() {
    const calls: unknown[] = [];
    const spy = vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(function (this: FakeEl) {
      calls.push(this);
    });
    return { calls, spy };
  }

  for (const l of [
    { name: 'Settings', open: openSettingsLazy, mod: panelMod.settings },
    { name: 'chapter select', open: openChapterSelectLazy, mod: panelMod.chapters },
  ] as const) {
    it(`lazy ${l.name}: the panel's onClose returns focus to the opener`, async () => {
      l.mod.mockReset();
      const opener = new FakeEl('button');
      const doc = {
        activeElement: opener,
        createElement: fakeDoc.createElement,
      } as unknown as Document;
      const outer = vi.fn();
      l.open(doc, new FakeEl('div') as never, { onClose: outer } as never);
      await vi.waitFor(() => expect(l.mod).toHaveBeenCalledOnce());
      const focus = vi.spyOn(opener, 'focus');
      const passed = l.mod.mock.calls[0]?.[2] as { onClose(): void };
      passed.onClose();
      expect(outer).toHaveBeenCalledOnce();
      expect(focus).toHaveBeenCalledOnce();
    });
  }

  it('Erase save then Yes moves focus to New game', () => {
    const a = setup(mid);
    a.click('Erase save');
    const { calls, spy } = trackFocus();
    try {
      (a.opened[0] as unknown as { onYes(): void }).onYes();
      expect(calls).toEqual([a.ctl.dom.newButton]);
    } finally {
      spy.mockRestore();
    }
  });

  it('first focus is Continue with a save and New game without one', () => {
    const { calls, spy } = trackFocus();
    try {
      const withSave = setup(mid);
      expect(calls).toEqual([withSave.ctl.dom.continueButton]);
      expect(withSave.ctl.dom.continueButton).toBeTruthy();
      calls.length = 0;
      const without = setup(fresh);
      expect(without.ctl.dom.continueButton).toBeFalsy();
      expect(calls).toEqual([without.ctl.dom.newButton]);
    } finally {
      spy.mockRestore();
    }
  });
});

describe('title opening in a very small window (T-2018)', () => {
  it.each([
    ['Continue with a save', mid],
    ['New game without one', fresh],
  ])('focuses %s without scrolling the name away', (_label, state) => {
    const focus = vi.spyOn(FakeEl.prototype, 'focus');
    try {
      setup(state);
      expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    } finally {
      focus.mockRestore();
    }
  });

  /** A title at its top; bringing the button into view scrolls by `by` px. */
  function opened(by: number) {
    const a = setup(mid);
    const root = a.ctl.dom.root as unknown as FakeEl & { scrollTop: number };
    const button = a.ctl.dom.continueButton as unknown as FakeEl & {
      scrollIntoView: (o: unknown) => void;
    };
    root.scrollTop = 0;
    button.scrollIntoView = vi.fn(() => {
      root.scrollTop += by;
    });
    const press = (key: string, more: object = {}) => {
      const preventDefault = vi.fn();
      const listener = root.listeners.get('keydown') as ((e: unknown) => void) | undefined;
      listener?.({ key, target: button, preventDefault, ...more });
      return preventDefault;
    };
    return { ...a, root, button, press };
  }

  it('ArrowDown brings the focused button into view, instead of its own scroll', () => {
    const t = opened(116);
    expect(t.press('ArrowDown')).toHaveBeenCalledOnce();
    expect(t.button.scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
  });

  it.each(['ArrowUp', 'ArrowLeft', 'ArrowRight'])(
    '%s does not scroll down from the top, and leaves ArrowDown its reveal',
    (key) => {
      const t = opened(116);
      expect(t.press(key)).not.toHaveBeenCalled();
      expect(t.button.scrollIntoView).not.toHaveBeenCalled();
      expect(t.press('ArrowDown')).toHaveBeenCalledOnce();
      expect(t.button.scrollIntoView).toHaveBeenCalledOnce();
    },
  );

  it('comes back from the trailer with the name still in view', () => {
    const { ctl, dir } = setup(mid);
    ctl.dispose();
    Object.assign(dir, { playTrailer: () => true });
    const next = createTitleController({
      doc: fakeDoc,
      host: new FakeEl('div') as unknown as HTMLElement,
      director: () => dir as never,
      storage: undefined,
      osPrefersReduced: () => false,
    });
    const focus = vi.spyOn(FakeEl.prototype, 'focus');
    try {
      expect(next.focusTrailer()).toBe(true);
      expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    } finally {
      focus.mockRestore();
      next.dispose();
    }
  });

  it('reveals on the first arrow only, so the arrows can scroll back up to the name', () => {
    const t = opened(116);
    t.press('ArrowDown');
    t.root.scrollTop = 0;
    expect(t.press('ArrowUp')).not.toHaveBeenCalled();
    expect(t.button.scrollIntoView).toHaveBeenCalledOnce();
  });

  it('leaves the arrows to scroll when the title has been scrolled by other means', () => {
    const t = opened(116);
    t.root.scrollTop = 40;
    expect(t.press('ArrowDown')).not.toHaveBeenCalled();
    expect(t.button.scrollIntoView).not.toHaveBeenCalled();
  });

  it('leaves the key alone when the button is in view already', () => {
    const t = opened(0);
    expect(t.press('ArrowDown')).not.toHaveBeenCalled();
  });

  it('ignores Tab, Enter, browser shortcuts and keys from outside the buttons', () => {
    const t = opened(116);
    t.press('Tab');
    t.press('Enter');
    t.press('ArrowLeft', { altKey: true });
    t.press('ArrowDown', { ctrlKey: true });
    t.press('ArrowDown', { metaKey: true });
    t.press('ArrowDown', { target: t.root });
    expect(t.button.scrollIntoView).not.toHaveBeenCalled();
    // None of them used up the one reveal.
    t.press('ArrowDown');
    expect(t.button.scrollIntoView).toHaveBeenCalledOnce();
  });

  it('drops the key listener with the title', () => {
    const t = opened(116);
    expect(t.root.listeners.has('keydown')).toBe(true);
    t.ctl.dispose();
    expect(t.root.listeners.has('keydown')).toBe(false);
  });
});

describe('name and button together in a tiny window (T-2022)', () => {
  const TINY = '(max-height:330px), (max-width:586px)';
  const ABOVE = 'html[data-text-size]:not([data-text-size="normal"]) ';
  const BIG = 'html:is([data-text-size="huge"],[data-text-size="max"]) ';
  const SECTION = '.ui-root > section[aria-label="Title"]';
  const BUTTON = `${SECTION} [data-title-buttons]>button`;
  /** The rules inside the media block with this query: each selector's declarations, joined. */
  const block = (query: string): Map<string, string> => {
    const css = String(TITLE_FIT_CSS)
      .split('@media ')
      .find((part) => part.startsWith(`${query}{`));
    const inside = (css ?? '').slice(query.length + 1, -1);
    const rules = new Map<string, string>();
    for (const [, selector, body] of inside.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const before = rules.get(selector!);
      rules.set(selector!, before ? `${before};${body}` : body!);
    }
    return rules;
  };
  /** A CSS length in px, for a 480x270 window, a root font size and the smallest UI scale. */
  const px = (value: string, rem: number): number => {
    const sum = value
      .replaceAll('var(--ui-scale,1)', '0.75')
      .replaceAll('var(--stage-w, 100vw)', '480')
      .replaceAll('var(--stage-h, 100vh)', '270')
      .replaceAll('env(safe-area-inset-top)', '0')
      .replaceAll('100vh', '270')
      .replaceAll('56.25vw', '270')
      .replace(/([\d.]+)rem/g, `($1 * ${rem})`)
      .replaceAll('px', '')
      .replaceAll('calc(', '(')
      .replaceAll('max(', 'Math.max(')
      .replaceAll('min(', 'Math.min(');
    return new Function(`return ${sum}`)() as number;
  };
  const nameSize = (rem: number): number => {
    const rule = block(TINY).get(`${ABOVE}${SECTION}>h1`) ?? '';
    return px(/font-size:(.*?) !important/.exec(rule)?.[1] ?? '0', rem);
  };

  it('puts its sheet in the section, so it goes when the title does', () => {
    const { root } = buildTitleDom(fakeDoc, {
      showContinue: false,
      onNewGame: vi.fn(),
      onContinue: vi.fn(),
    }) as unknown as { root: FakeEl };
    expect(root.children.map((c) => c.textContent)).toContain(TITLE_FIT_CSS);
  });

  it('leaves normal text, and any window over 800x450, as they were', () => {
    const queries = [...String(TITLE_FIT_CSS).matchAll(/@media ([^{]+)\{/g)].map((m) => m[1]);
    expect(queries).toEqual(['(max-height:450px), (max-width:800px)', TINY, '(max-height:330px)']);
    expect(String(TITLE_FIT_CSS).startsWith('@media ')).toBe(true);
    for (const query of queries) {
      for (const selector of block(query!).keys()) {
        expect([ABOVE, BIG].some((at) => selector.startsWith(at))).toBe(true);
      }
    }
  });

  it.each([
    ['large', 20, 1.25],
    ['huge', 24, 1.5],
    ['largest', 32, 2],
  ])('keeps the name bigger than the button text at %s text', (_label, rem) => {
    const button = 1.5 * rem * 0.75;
    expect(nameSize(rem)).toBeGreaterThan(button);
    // One line: the name is about 9.7 of its font sizes wide in the serif, 10.5 in the plain font.
    expect(nameSize(rem) * 10.5).toBeLessThan(480 - 15);
  });

  it('holds the name and a two-line button above the edge at 480x270, largest text', () => {
    const rem = 32;
    const rules = block(TINY);
    const button = rules.get(`${ABOVE}${BUTTON}`) ?? '';
    const padding = px(/padding:(\S+)/.exec(button)?.[1] ?? '99px', rem);
    const lineHeight = Number(/line-height:([\d.]+)/.exec(button)?.[1]);
    const gap = px(/gap:(\S+)/.exec(rules.get(`${ABOVE}${SECTION}`) ?? '')?.[1] ?? '99px', rem);
    // Two 2px borders, two lines of text.
    const buttonHeight = 4 + 2 * padding + 2 * 1.5 * rem * 0.75 * lineHeight;
    const caption = px(CAPTION_CLEAR, rem);
    const link = px(/border-bottom:(.*) solid transparent\}/.exec(TITLE_LINK_CLEAR_CSS)![1]!, rem);
    const ring = 5;
    expect(nameSize(rem) + gap + buttonHeight + ring).toBeLessThanOrEqual(270 - caption - link);
  });

  it('keeps the name on one line in a short window at huge and largest text', () => {
    const rule = block('(max-height:450px), (max-width:800px)').get(`${BIG}${SECTION}>h1`) ?? '';
    const size = /font-size:(.*?) !important/.exec(rule)?.[1] ?? '0';
    // The wider plain font: about 10.5 of its font sizes.
    expect(px(size, 32) * 10.5).toBeLessThan(480 - 15);
    expect(px(size, 32)).toBeGreaterThan(1.5 * 32 * 0.75);
  });

  it('leaves room beside a full-width button for its focus ring', () => {
    // The tiny windows are all inside this one. !important: the button has its own inline width.
    const rules = block('(max-height:450px), (max-width:800px)');
    expect(rules.get(`${ABOVE}${BUTTON}`)).toBe('max-width:calc(100% - 10px) !important');
  });

  it('moves "Early preview" to the corner only where height is shortest and text is largest', () => {
    const rules = block('(max-height:330px)');
    // Out of the scroll box it would show half hidden behind a panel, so it goes while one is open.
    // Panels mount outside the title and its `.ui-root`, so the whole page is searched.
    const underPanel = `${BIG}body:has([aria-modal="true"]:not([hidden],[hidden] *)) ${SECTION}>h1+p`;
    expect([...rules.keys()]).toEqual([`${BIG}${SECTION}>h1+p`, underPanel]);
    expect(rules.get(`${BIG}${SECTION}>h1+p`)).toContain('position:fixed;left:8px;bottom:8px');
    expect(rules.get(underPanel)).toBe('visibility:hidden');
  });
});

describe('lazy Settings and chapter panels', () => {
  const lazy = [
    { name: 'Settings', open: openSettingsLazy, mod: panelMod.settings },
    { name: 'chapter select', open: openChapterSelectLazy, mod: panelMod.chapters },
  ] as const;

  it('TitleScene.ts has no value import of either panel module', () => {
    const src = readFileSync(new URL('./TitleScene.ts', import.meta.url), 'utf8');
    for (const m of ['SettingsPanel', 'ChapterSelectPanel'])
      expect(src).not.toMatch(
        new RegExp(`^import\\s+(?!type\\b)[^;]*from\\s+'\\.\\./ui/${m}'`, 'm'),
      );
  });

  for (const l of lazy) {
    it(`${l.name}: opens after the import resolves, passes onClose through`, async () => {
      l.mod.mockReset();
      const close = vi.fn();
      l.mod.mockReturnValueOnce({ root: {}, close });
      const onClose = vi.fn();
      const h = l.open(fakeDoc, new FakeEl('div') as never, { onClose } as never);
      expect(l.mod).not.toHaveBeenCalled();
      await new Promise((r) => setTimeout(r, 0));
      expect(l.mod).toHaveBeenCalledOnce();
      h.close();
      expect(close).toHaveBeenCalledOnce();
    });

    it(`${l.name}: closing before the import resolves opens nothing`, async () => {
      l.mod.mockReset();
      const h = l.open(fakeDoc, new FakeEl('div') as never, { onClose: vi.fn() } as never);
      h.close();
      await new Promise((r) => setTimeout(r, 0));
      expect(l.mod).not.toHaveBeenCalled();
    });

    it(`${l.name}: an import error calls onClose then onError`, async () => {
      l.mod.mockReset();
      vi.resetModules();
      vi.doMock(l.name === 'Settings' ? '../ui/SettingsPanel' : '../ui/ChapterSelectPanel', () => {
        throw new Error('chunk failed');
      });
      const fresh = await import('./TitleScene');
      const open = l.name === 'Settings' ? fresh.openSettingsLazy : fresh.openChapterSelectLazy;
      const order: string[] = [];
      open(
        fakeDoc,
        new FakeEl('div') as never,
        {
          onClose: () => order.push('close'),
          onError: () => order.push('error'),
        } as never,
      );
      await vi.waitFor(() => expect(order).toEqual(['close', 'error']));
      vi.doUnmock(l.name === 'Settings' ? '../ui/SettingsPanel' : '../ui/ChapterSelectPanel');
    });
  }

  it('Settings: a patch reaches onSettingsChange and a second click is ignored', () => {
    const changed = vi.fn();
    const dir = { state: mid, updateSettings: vi.fn(), chapterChoices: () => [] };
    const settings = vi.fn(() => ({ close() {} }));
    const ctl = createTitleController({
      doc: fakeDoc,
      host: new FakeEl('div') as unknown as HTMLElement,
      director: () => dir as never,
      storage: undefined,
      osPrefersReduced: () => false,
      onSettingsChange: changed,
      panels: { settings, chapters: vi.fn(), confirm: vi.fn() } as never,
    });
    const b = ctl.dom.buttons.find((x) => x.textContent === 'Settings') as unknown as FakeEl;
    b.listeners.get('click')?.();
    b.listeners.get('click')?.();
    expect(settings).toHaveBeenCalledOnce();
  });
});

describe('an old title error goes on the next try (T-1862)', () => {
  const five = [
    { label: 'Settings', failed: TITLE_TEXTS.settingsFailed },
    { label: 'Explore the universe', failed: TITLE_TEXTS.exploreFailed },
    { label: 'Fact book', failed: TITLE_TEXTS.factBookFailed },
    { label: 'Credits', failed: TITLE_TEXTS.creditsFailed },
    { label: 'Chapters', failed: TITLE_TEXTS.chaptersFailed },
  ];
  /** What a lazy opener does when its code cannot be loaded. */
  const fail = (o: Opts | undefined): void => {
    o?.['onClose']?.();
    o?.['onError']?.();
  };

  for (const f of five) {
    it(`${f.label}: a later try that works leaves the status empty`, () => {
      const onNewTry = vi.fn();
      const a = setup(done, true, onNewTry);
      a.click(f.label);
      fail(a.opened[0]);
      expect(a.ctl.dom.status.textContent).toBe(f.failed);
      a.click(f.label);
      expect(a.opened).toHaveLength(2);
      expect(a.ctl.dom.status.textContent).toBe('');
      expect(onNewTry).toHaveBeenCalledTimes(2);
    });

    it(`${f.label}: failing twice empties the status before setting it again`, () => {
      const a = setup(done);
      const writes: string[] = [];
      let text = '';
      Object.defineProperty(a.ctl.dom.status, 'textContent', {
        get: () => text,
        set: (v: string) => {
          text = v;
          writes.push(v);
        },
      });
      a.click(f.label);
      fail(a.opened[0]);
      a.click(f.label);
      fail(a.opened[1]);
      expect(writes.slice(-3)).toEqual([f.failed, '', f.failed]);
    });
  }

  it("another button's try also clears the message, and closes the earlier try", () => {
    const a = setup(done);
    a.click('Credits');
    fail(a.opened[0]);
    a.click('Fact book');
    expect(a.ctl.dom.status.textContent).toBe('');
    a.click('Settings');
    expect(a.closes[1]).toHaveBeenCalledOnce();
  });

  it('an earlier try that was replaced reports nothing when its load fails late', async () => {
    vi.resetModules();
    vi.doMock('../ui/SettingsPanel', () => {
      throw new Error('chunk failed');
    });
    const { openSettingsLazy: open } = await import('./TitleScene');
    const host = new FakeEl('div') as never;
    const early = { onClose: vi.fn(), onError: vi.fn() };
    const later = { onClose: vi.fn(), onError: vi.fn() };
    open(fakeDoc, host, early as never).close();
    open(fakeDoc, host, later as never);
    await vi.waitFor(() => expect(later.onError).toHaveBeenCalledOnce());
    expect(early.onError).not.toHaveBeenCalled();
    vi.doUnmock('../ui/SettingsPanel');
  });
});

/** Minimal emitter that honours the context argument, like Phaser's. */
class CtxEmitter {
  private fns: { event: string; fn: (...a: unknown[]) => void; ctx: unknown; once?: boolean }[] =
    [];
  on(event: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.fns.push({ event, fn, ctx });
    return this;
  }
  once(event: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.fns.push({ event, fn, ctx, once: true });
    return this;
  }
  off(event: string, fn: (...a: unknown[]) => void, ctx?: unknown): this {
    this.fns = this.fns.filter((l) => !(l.event === event && l.fn === fn && l.ctx === ctx));
    return this;
  }
  emit(event: string, ...args: unknown[]): void {
    for (const l of [...this.fns]) {
      if (l.event !== event) continue;
      if (l.once) this.fns = this.fns.filter((other) => other !== l);
      l.fn.apply(l.ctx, args);
    }
  }
  listenerCount(event: string): number {
    return this.fns.filter((l) => l.event === event).length;
  }
}

describe('registry reducedMotion change', () => {
  function boot() {
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const events = { once: () => {}, off: () => {} };
    const registryEvents = new CtxEmitter();
    const pulse = { remove: vi.fn() };
    const addCounter = vi.fn(() => pulse);
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      create(): void;
      teardown(): void;
    };
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: { get: () => undefined, events: registryEvents },
      tweens: { addCounter },
      scale: { width: 1, height: 1 },
      cameras: { main: { setBackgroundColor: () => {} } },
      add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
      events,
    });
    scene.create();
    const root = parent.children[0] as FakeEl;
    return { scene, registryEvents, pulse, addCounter, heading: root.children[0] as FakeEl };
  }

  it('stops the pulse and snaps to full size when Less motion turns on', () => {
    const { registryEvents, pulse, addCounter, heading } = boot();
    expect(addCounter).toHaveBeenCalledTimes(1);
    expect(heading.style['transform']).toBe(`scale(${PULSE_MIN})`);
    registryEvents.emit('changedata-reducedMotion', {}, true, false);
    expect(pulse.remove).toHaveBeenCalledOnce();
    expect(heading.style['transform']).toBe(`scale(${PULSE_MAX})`);
    expect(addCounter).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });

  it('ignores a change to off while the scene runs', () => {
    const { registryEvents, pulse, addCounter, heading } = boot();
    registryEvents.emit('changedata-reducedMotion', {}, false, true);
    expect(pulse.remove).not.toHaveBeenCalled();
    expect(addCounter).toHaveBeenCalledTimes(1);
    expect(heading.style['transform']).toBe(`scale(${PULSE_MIN})`);
    vi.unstubAllGlobals();
  });

  it('keeps one listener across a restart and none after shutdown', () => {
    const { scene, registryEvents } = boot();
    expect(registryEvents.listenerCount('changedata-reducedMotion')).toBe(1);
    scene.create(); // restart without an intervening teardown
    expect(registryEvents.listenerCount('changedata-reducedMotion')).toBe(1);
    scene.teardown();
    expect(registryEvents.listenerCount('changedata-reducedMotion')).toBe(0);
    vi.unstubAllGlobals();
  });
});

describe('TitleScene real lazy Credits focus', () => {
  class FocusEl {
    children: FocusEl[] = [];
    style: Record<string, string> = {};
    listeners = new Map<string, Set<(e: unknown) => void>>();
    attrs: Record<string, string> = {};
    textContent = '';
    type = '';
    isConnected = true;
    parent: FocusEl | null = null;
    constructor(
      readonly tag: string,
      readonly doc: { activeElement: FocusEl | null },
    ) {}
    setAttribute(k: string, v: string): void {
      this.attrs[k] = v;
    }
    removeAttribute(k: string): void {
      delete this.attrs[k];
    }
    replaceChildren(...c: FocusEl[]): void {
      this.children = c;
    }
    appendChild(c: FocusEl): void {
      c.parent = this;
      this.children.push(c);
    }
    addEventListener(n: string, f: (e: unknown) => void): void {
      if (!this.listeners.has(n)) this.listeners.set(n, new Set());
      this.listeners.get(n)?.add(f);
    }
    removeEventListener(n: string, f: (e: unknown) => void): void {
      this.listeners.get(n)?.delete(f);
    }
    remove(): void {
      if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this);
      this.parent = null;
    }
    focus(): void {
      this.doc.activeElement = this;
    }
    contains(n: FocusEl): boolean {
      return n === this || this.children.some((c) => c.contains(n));
    }
    click(): void {
      for (const f of [...(this.listeners.get('click') ?? [])]) f({});
    }
    find(tag: string): FocusEl | undefined {
      if (this.tag === tag) return this;
      for (const c of this.children) {
        const r = c.find(tag);
        if (r) return r;
      }
      return undefined;
    }
  }

  it('after the lazy import, closing Credits puts focus back on the Credits button', async () => {
    const doc = {
      activeElement: null as FocusEl | null,
      createElement(t: string) {
        return new FocusEl(t, doc);
      },
      addEventListener() {},
      removeEventListener() {},
    };
    const host = new FocusEl('div', doc);
    const ctl = createTitleController({
      doc: doc as unknown as Document,
      host: host as unknown as HTMLElement,
      director: () => undefined,
      storage: undefined,
      osPrefersReduced: () => false,
    });
    const creditsBtn = ctl.dom.buttons.find(
      (b) => b.textContent === 'Credits',
    ) as unknown as FocusEl;
    // Warm the module cache so a busy machine's first load is not inside waitFor's 1 s limit.
    // The click below still goes through the scene's own import().
    await Promise.all([import('../ui/CreditsPanel'), import('../ui/creditsSource')]);
    creditsBtn.focus();
    creditsBtn.click();
    const dialog = () => host.children.find((c) => c.attrs['role'] === 'dialog');
    await vi.waitFor(() => expect(dialog()).toBeDefined());
    const close = dialog()?.find('button') as FocusEl;
    expect(doc.activeElement).toBe(close);
    close.click();
    expect(doc.activeElement).toBe(creditsBtn);
    ctl.dispose();
  });
});

describe('plain star field backing (T-1950)', () => {
  /** The page colour as `index.html` writes it. */
  const page = /html,\s*body \{[^}]*?background: (#[0-9a-fA-F]{6});/.exec(
    readFileSync('index.html', 'utf8'),
  )![1]!;

  /** A Title with no WebGL2, so it draws the plain star field. */
  function boot(highContrast: boolean) {
    const attrs = { 'data-high-contrast': String(highContrast) };
    const parent = new FakeEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
      documentElement: { getAttribute: (k: string) => attrs[k as keyof typeof attrs] ?? null },
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    const director = {
      state: { ...fresh, settings: { textSize: 'normal', reducedMotion: false, highContrast } },
      updateSettings: (patch: { highContrast: boolean }) => {
        attrs['data-high-contrast'] = String(patch.highContrast);
      },
    };
    const paint = vi.fn<(colour: number) => void>();
    const graphics = vi.fn(() => ({ fillStyle() {}, fillCircle() {}, destroy() {} }));
    const scene = new TitleScene() as unknown as Record<string, unknown> & { create(): void };
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: {
        get: (k: string) => (k === 'director' ? director : undefined),
        events: new CtxEmitter(),
      },
      tweens: { addCounter: () => ({ remove: () => {} }) },
      scale: { width: 100, height: 100 },
      cameras: { main: { setBackgroundColor: paint } },
      add: { graphics },
      events: { once: () => {}, off: () => {} },
    });
    scene.create();
    const root = parent.children[0] as FakeEl;
    const settingsButton = (root.children[2] as FakeEl).children.find(
      (b) => b.textContent === 'Settings',
    )!;
    const backing = (): string => `#${paint.mock.lastCall![0].toString(16).padStart(6, '0')}`;
    return { paint, graphics, settingsButton, backing };
  }
  const drawn = (graphics: ReturnType<typeof vi.fn>): Promise<void> =>
    vi.waitFor(() => expect(graphics).toHaveBeenCalledOnce());

  it('is the page colour outside high contrast', async () => {
    const { graphics, backing } = boot(false);
    await drawn(graphics);
    expect(backing()).toBe(page.toLowerCase());
    vi.unstubAllGlobals();
  });

  it('stays black in high contrast', async () => {
    const { graphics, backing } = boot(true);
    await drawn(graphics);
    expect(backing()).toBe('#000000');
    vi.unstubAllGlobals();
  });

  it('follows high contrast when it is switched in Settings', async () => {
    // An earlier test's doUnmock dropped the file's mock of the panel: put it back.
    vi.resetModules();
    vi.doMock('../ui/SettingsPanel', () => ({ openSettingsPanel: panelMod.settings }));
    panelMod.settings.mockReset();
    panelMod.settings.mockReturnValue({ close() {} });
    const { graphics, settingsButton, backing } = boot(false);
    await drawn(graphics);
    settingsButton.listeners.get('click')?.();
    await vi.waitFor(() => expect(panelMod.settings).toHaveBeenCalledOnce());
    const opts = panelMod.settings.mock.calls[0]![2] as {
      onChange(patch: { highContrast: boolean }): void;
    };
    opts.onChange({ highContrast: true });
    expect(backing()).toBe('#000000');
    opts.onChange({ highContrast: false });
    expect(backing()).toBe(page.toLowerCase());
    expect(graphics).toHaveBeenCalledOnce(); // the stars are not drawn twice
    vi.doUnmock('../ui/SettingsPanel');
    vi.unstubAllGlobals();
  });

  it('keeps the title text at 4.5:1 or more on the page colour', () => {
    const { root, heading, preview, status } = buildTitleDom(fakeDoc, {
      showContinue: false,
      onNewGame: vi.fn(),
      onContinue: vi.fn(),
    }) as unknown as { root: FakeEl; heading: FakeEl; preview: FakeEl; status: FakeEl };
    expect(root.style['background']).toBeUndefined(); // the text sits straight on the backing
    for (const el of [heading, preview, status]) {
      expect(contrastRatio(el.style['color']!, page)).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('held Enter on the Title and its dialogs (T-2078)', () => {
  type Handler = (e: unknown) => void;

  /**
   * A page with a keyboard: document listeners keep their capture flag (removing one needs the
   * same flag), and Enter clicks the focused button unless a listener prevented it.
   */
  function page() {
    const listeners: Array<{ type: string; fn: Handler; capture: boolean }> = [];
    const find = (type: string, fn: Handler, capture: boolean): number =>
      listeners.findIndex((l) => l.type === type && l.fn === fn && l.capture === capture);
    class KeyEl extends FakeEl {
      clicks = new Set<Handler>();
      override addEventListener(n: string, f: Handler): void {
        if (n === 'click') this.clicks.add(f);
      }
      override removeEventListener(n: string, f?: Handler): void {
        if (n === 'click' && f) this.clicks.delete(f);
      }
      override focus(): void {
        doc.activeElement = this;
      }
    }
    const doc = {
      activeElement: null as KeyEl | null,
      createElement: (t: string): KeyEl =>
        t === 'canvas' ? ({ getContext: () => null } as unknown as KeyEl) : new KeyEl(t),
      body: new FakeEl('body'),
      addEventListener(type: string, fn: Handler, capture = false) {
        if (find(type, fn, capture) < 0) listeners.push({ type, fn, capture });
      },
      removeEventListener(type: string, fn: Handler, capture = false) {
        const i = find(type, fn, capture);
        if (i >= 0) listeners.splice(i, 1);
      },
    };
    /** One keydown on the focused element; true when it was prevented. */
    const key = (name: string, repeat = false): boolean => {
      const target = doc.activeElement;
      let prevented = false;
      let stopped = false;
      const e = {
        key: name,
        repeat,
        target,
        preventDefault: () => (prevented = true),
        stopPropagation: () => (stopped = true),
      };
      for (const capture of [true, false]) {
        if (!capture && stopped) break;
        for (const l of [...listeners]) {
          if (l.type === 'keydown' && l.capture === capture) l.fn(e);
        }
      }
      if (!prevented && name === 'Enter' && target?.tag === 'button') {
        for (const f of [...target.clicks]) f({});
      }
      return prevented;
    };
    const press = (): boolean => key('Enter');
    /** Enter held: the press, then its auto-repeats, each on whatever has the focus by then. */
    const hold = (): void => {
      key('Enter');
      for (let i = 0; i < 4; i++) key('Enter', true);
    };
    return { doc, listeners, key, press, hold };
  }

  /** The Title with stand-in dialogs that take the focus and give it back, like the real ones. */
  function boot(state: unknown) {
    const kb = page();
    const { doc } = kb;
    const shown: string[] = [];
    let opens = 0;
    let buttonsUp: Array<NonNullable<typeof doc.activeElement>> = [];
    const dialog = (buttons: Array<[string, () => void]>) => {
      const opener = doc.activeElement;
      const id = `dialog ${++opens}`;
      shown.push(id);
      const close = (): void => {
        const i = shown.indexOf(id);
        if (i < 0) return;
        shown.splice(i, 1);
        opener?.focus();
      };
      const made = buttons.map(([label, then]) => {
        const b = doc.createElement('button');
        b.textContent = label;
        b.addEventListener('click', () => {
          close();
          then();
        });
        return b;
      });
      made[0]?.focus();
      buttonsUp = made;
      return { root: doc.createElement('div'), close };
    };
    const panel = (_d: unknown, _h: unknown, o: { onClose(): void }) =>
      dialog([['Close', () => o.onClose()]]);
    const confirm = (_d: unknown, _h: unknown, o: { onNo(): void; onYes(): void }) =>
      dialog([
        ['No', () => o.onNo()],
        ['Yes', () => o.onYes()],
      ]);
    const dir = {
      state,
      begin: vi.fn(),
      newGame: vi.fn(),
      eraseSave: vi.fn(() => {
        dir.state = fresh;
        return true;
      }),
      updateSettings: vi.fn(),
      chapterChoices: vi.fn(() => []),
      replayChapter: vi.fn(() => true),
    };
    const ctl = createTitleController({
      doc: doc as unknown as Document,
      host: doc.createElement('div') as unknown as HTMLElement,
      director: () => dir as never,
      storage: undefined,
      osPrefersReduced: () => false,
      panels: {
        confirm,
        settings: panel,
        chapters: panel,
        credits: panel,
        factBook: panel,
        explore: panel,
      } as never,
    });
    const button = (label: string) =>
      ctl.dom.buttons.find((b) => b.textContent === label) as unknown as NonNullable<
        typeof doc.activeElement
      >;
    const inDialog = (label: string) => buttonsUp.find((b) => b.textContent === label)!;
    return { ...kb, ctl, dir, shown, button, inDialog, opened: () => opens };
  }

  const openers = [
    'Settings',
    'Fact book',
    'Credits',
    'Chapters',
    'Explore the universe',
    'New game',
    'Erase save',
  ];

  it.each(openers)('%s: Enter held on the close button does not reopen it', (label) => {
    const t = boot(done);
    t.button(label).focus();
    t.press();
    expect(t.shown).toHaveLength(1);
    t.hold(); // on Close (or No)
    expect(t.shown).toEqual([]);
    expect(t.opened()).toBe(1);
    expect(t.doc.activeElement).toBe(t.button(label));
    t.press(); // released and pressed again
    expect(t.opened()).toBe(2);
    expect(t.shown).toHaveLength(1);
  });

  it.each(openers)('%s: Enter held on the button opens it once and leaves it open', (label) => {
    const t = boot(done);
    t.button(label).focus();
    t.hold();
    expect(t.opened()).toBe(1);
    expect(t.shown).toHaveLength(1);
  });

  it('Enter held on Erase save, Yes, does not go on to start a new game', () => {
    const t = boot(done);
    t.button('Erase save').focus();
    t.press();
    t.inDialog('Yes').focus();
    t.hold();
    expect(t.dir.eraseSave).toHaveBeenCalledOnce();
    expect(t.doc.activeElement).toBe(t.ctl.dom.newButton);
    expect(t.dir.newGame).not.toHaveBeenCalled();
    t.press();
    expect(t.dir.newGame).toHaveBeenCalledOnce();
  });

  it('keeps the repeats of a press that stays on its button, and every other key', () => {
    const t = boot(done);
    const own = t.doc.createElement('button');
    const clicked = vi.fn();
    own.addEventListener('click', clicked);
    own.focus();
    t.hold();
    expect(clicked).toHaveBeenCalledTimes(5);

    t.button('Settings').focus();
    t.press();
    t.hold(); // closes it; Enter is still down on the Settings button
    for (const name of ['ArrowDown', 'Tab', ' ', 'Escape']) {
      expect(t.key(name, true)).toBe(false);
      expect(t.key(name)).toBe(false);
    }
  });

  it('a Title that appears with Enter already held does not take the repeats', () => {
    const t = boot(mid);
    t.key('Enter', true);
    t.key('Enter', true);
    expect(t.dir.begin).not.toHaveBeenCalled();
    t.press();
    expect(t.dir.begin).toHaveBeenCalledOnce();
  });

  it('dispose takes the document listener away', () => {
    const t = boot(done);
    expect(t.listeners.filter((l) => l.type === 'keydown')).toHaveLength(1);
    t.ctl.dispose();
    expect(t.listeners).toEqual([]);
  });

  it('a scene restarted twice has one listener while it is up and none after shutdown', () => {
    const kb = page();
    const parent = new FakeEl('div');
    vi.stubGlobal('document', kb.doc);
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    let shutdown: (() => void) | undefined;
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      init(): void;
      create(): void;
    };
    Object.assign(scene, {
      game: { canvas: { parentElement: parent } },
      registry: { get: () => undefined, events: new CtxEmitter() },
      tweens: { addCounter: () => ({ remove: () => {} }) },
      scale: { width: 100, height: 100 },
      cameras: { main: { setBackgroundColor: () => {} } },
      add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
      events: {
        once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
        off: () => {},
      },
    });
    for (let run = 0; run < 3; run++) {
      scene.init();
      scene.create();
      expect(kb.listeners).toHaveLength(1);
      expect(kb.key('Enter', true)).toBe(true);
      shutdown?.();
      expect(kb.listeners).toEqual([]);
      expect(kb.key('Enter', true)).toBe(false);
    }
    vi.unstubAllGlobals();
  });
});

describe('a press beside a Title dialog (T-2083)', () => {
  /** The game box: it takes the attribute and the listener, and can say a dialog is open in it. */
  class BoxEl extends FakeEl {
    readonly presses = new Set<(e: unknown) => void>();
    dialogOpen = false;
    override addEventListener(n: string, f: () => void): void {
      if (n === 'pointerdown') this.presses.add(f);
    }
    override removeEventListener(n: string, f?: () => void): void {
      if (n === 'pointerdown' && f) this.presses.delete(f);
    }
    querySelector(): object | null {
      return this.dialogOpen ? {} : null;
    }
    /** A press that lands on `target`; true when the box cancelled it, so the focus stays put. */
    press(target: unknown = this): boolean {
      let cancelled = false;
      const e = { target, preventDefault: () => (cancelled = true) };
      for (const f of this.presses) f(e);
      return cancelled;
    }
  }
  const shielded = (box: BoxEl): boolean => 'data-dialog-shield' in box.attrs;
  const control = (box: BoxEl) =>
    createTitleController({
      doc: fakeDoc,
      host: box as unknown as HTMLElement,
      director: () => undefined,
      storage: undefined,
      osPrefersReduced: () => false,
    });

  it('the box is shielded, and only a press beside an open dialog is cancelled', () => {
    const box = new BoxEl('div');
    const ctl = control(box);
    expect(shielded(box)).toBe(true);
    expect(box.press()).toBe(false); // no dialog: the Title works as usual
    box.dialogOpen = true;
    expect(box.press()).toBe(true);
    expect(box.press(new FakeEl('button'))).toBe(false); // inside the dialog
    ctl.dispose();
  });

  it('dispose leaves nothing on the box', () => {
    const box = new BoxEl('div');
    const ctl = control(box);
    ctl.dispose();
    box.dialogOpen = true;
    expect(shielded(box)).toBe(false);
    expect(box.presses.size).toBe(0);
    expect(box.press()).toBe(false);
  });

  it('a scene restarted twice shields the box while it is up and leaves nothing on it', () => {
    const box = new BoxEl('div');
    vi.stubGlobal('document', {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
    });
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    let shutdown: (() => void) | undefined;
    const scene = new TitleScene() as unknown as Record<string, unknown> & {
      init(): void;
      create(): void;
    };
    Object.assign(scene, {
      game: { canvas: { parentElement: box } },
      registry: { get: () => undefined, events: new CtxEmitter() },
      tweens: { addCounter: () => ({ remove: () => {} }) },
      scale: { width: 100, height: 100 },
      cameras: { main: { setBackgroundColor: () => {} } },
      add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
      events: {
        once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
        off: () => {},
      },
    });
    for (let run = 0; run < 3; run++) {
      scene.init();
      scene.create();
      expect(shielded(box)).toBe(true);
      expect(box.presses.size).toBe(1);
      shutdown?.();
      expect(shielded(box)).toBe(false);
      expect(box.presses.size).toBe(0);
    }
    vi.unstubAllGlobals();
  });
});

describe('the title name follows Plain font (T-2088)', () => {
  const base = newSave().settings;
  /** The page root as applySettings writes it, and as displayFontStack reads it. */
  const page = () => {
    const attrs: Record<string, string> = {};
    const props = new Map<string, string>();
    return {
      props,
      style: {
        fontSize: '',
        setProperty: (k: string, v: string) => void props.set(k, v),
        removeProperty: (k: string) => void props.delete(k),
      },
      setAttribute: (k: string, v: string) => void (attrs[k] = v),
      getAttribute: (k: string) => attrs[k] ?? null,
    };
  };

  it.each([false, true])('both ways without a rebuild, built with the setting %s', (saved) => {
    const root = page();
    const set = (plainFont: boolean): void =>
      applySettings(root as unknown as HTMLElement, { ...base, plainFont }, false);
    vi.stubGlobal('document', { documentElement: root });
    try {
      set(saved);
      const { heading } = buildTitleDom(fakeDoc, {
        showContinue: false,
        onNewGame: vi.fn(),
        onContinue: vi.fn(),
      });
      /** What a browser draws: the variable on the root, else the fallback beside it. */
      const drawn = (): string => {
        const font = heading.style['fontFamily'] ?? '';
        const live = /^var\((--[\w-]+), (.*)\)$/.exec(font);
        return live ? (root.props.get(live[1]!) ?? live[2]!) : font;
      };
      for (const plainFont of [saved, !saved, saved]) {
        set(plainFont);
        expect(drawn()).toBe(plainFont ? plainDisplayFontStack() : bodyFontStack());
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('title teardown when a step throws (T-2088)', () => {
  /** The game box, counting its shield's press listener. */
  class Box extends FakeEl {
    readonly presses = new Set<unknown>();
    override addEventListener(n: string, f: () => void): void {
      if (n === 'pointerdown') this.presses.add(f);
    }
    override removeEventListener(n: string, f?: () => void): void {
      if (n === 'pointerdown') this.presses.delete(f);
    }
  }
  /** A document that keeps what listens on it. */
  const page = () => {
    const listeners = new Set<unknown>();
    const doc = {
      createElement: (t: string) => (t === 'canvas' ? { getContext: () => null } : new FakeEl(t)),
      body: new FakeEl('body'),
      addEventListener: (_n: string, f: unknown) => void listeners.add(f),
      removeEventListener: (_n: string, f: unknown) => void listeners.delete(f),
    };
    return { doc, listeners };
  };
  const expectCleared = (box: Box, listeners: Set<unknown>): void => {
    expect(box.attrs['data-dialog-shield']).toBeUndefined();
    expect(box.presses.size).toBe(0);
    expect(listeners.size).toBe(0);
    expect((box.children[0] as FakeEl).removed).toBe(true);
  };

  it('dispose lifts the shield and takes the title away when closing the dialog throws', () => {
    const box = new Box('div');
    const { doc, listeners } = page();
    const ctl = createTitleController({
      doc: doc as unknown as Document,
      host: box as unknown as HTMLElement,
      director: () => undefined,
      storage: undefined,
      osPrefersReduced: () => false,
      panels: {
        credits: () => ({
          close: () => {
            throw new Error('close failed');
          },
        }),
      } as unknown as NonNullable<Parameters<typeof createTitleController>[0]['panels']>,
    });
    const credits = ctl.dom.buttons.find((b) => b.textContent === 'Credits');
    (credits as unknown as FakeEl).listeners.get('click')?.();
    expect(() => ctl.dispose()).toThrow('close failed');
    expectCleared(box, listeners);
  });

  it('the scene still disposes the title when the unmount throws', () => {
    const box = new Box('div');
    const { doc, listeners } = page();
    vi.stubGlobal('document', doc);
    vi.stubGlobal('window', {
      matchMedia: () => ({
        matches: false,
        addEventListener: () => {},
        removeEventListener: () => {},
      }),
      localStorage: { getItem: () => null },
    });
    try {
      let shutdown: (() => void) | undefined;
      const scene = new TitleScene() as unknown as Record<string, unknown> & {
        init(): void;
        create(): void;
      };
      const pulse = { remove: vi.fn() };
      Object.assign(scene, {
        game: { canvas: { parentElement: box } },
        registry: { get: () => undefined, events: new CtxEmitter() },
        tweens: { addCounter: () => pulse },
        scale: { width: 100, height: 100 },
        cameras: { main: { setBackgroundColor: () => {} } },
        add: { graphics: () => ({ fillStyle() {}, fillCircle() {}, destroy() {} }) },
        events: {
          once: (_e: string, f: () => void, c: unknown) => (shutdown = f.bind(c)),
          off: () => {},
        },
      });
      scene.init();
      scene.create();
      expect(box.attrs['data-dialog-shield']).toBe('');
      scene['stage'] = {};
      scene['host'] = {
        unmount: () => {
          throw new Error('unmount failed');
        },
      };
      expect(() => shutdown?.()).toThrow('unmount failed');
      expectCleared(box, listeners);
      expect(pulse.remove).toHaveBeenCalledOnce();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe('a Title panel that does not open (T-2100)', () => {
  type Lazy = (doc: Document, host: HTMLElement, opts: never) => { close(): void };
  const panels = [
    {
      name: 'openSettingsLazy',
      log: 'Settings could not open',
      path: '../ui/SettingsPanel',
      key: 'openSettingsPanel',
      open: openSettingsLazy as Lazy,
      mod: panelMod.settings,
    },
    {
      name: 'openChapterSelectLazy',
      log: 'Chapter list could not open',
      path: '../ui/ChapterSelectPanel',
      key: 'openChapterSelect',
      open: openChapterSelectLazy as Lazy,
      mod: panelMod.chapters,
    },
    {
      name: 'openFactBookLazy',
      log: 'Fact book could not open',
      path: '../ui/FactBookPanel',
      key: 'openFactBookPanel',
      open: openFactBookLazy as Lazy,
      mod: factMod.open,
    },
    {
      name: 'openExploreLazy',
      log: 'Explore could not open',
      path: '../ui/ExplorePanel',
      key: 'openExplorePanel',
      open: openExploreLazy as Lazy,
      mod: exploreMod.open,
    },
  ] as const;

  const recorder = () => {
    const order: string[] = [];
    const opts = {
      groups: [],
      onClose: () => order.push('close'),
      onError: () => order.push('error'),
    } as never;
    return { order, opts };
  };
  const settle = () => new Promise((r) => setTimeout(r, 0));

  // The throwing opens come first: the load failures below replace the module mocks.
  for (const p of panels) {
    it(`${p.name}: a throwing open is logged once and recovers`, async () => {
      // An earlier test's doUnmock can drop the file's mock of the panel: put it back.
      vi.doMock(p.path, () => ({ [p.key]: p.mod }));
      const boom = new Error('open broke');
      p.mod.mockReset();
      p.mod.mockImplementationOnce(() => {
        throw boom;
      });
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { order, opts } = recorder();
      const handle = p.open(fakeDoc, new FakeEl('div') as never, opts);
      await vi.waitFor(() => expect(order).toEqual(['close', 'error']));
      await settle();
      handle.close();
      expect(order).toEqual(['close', 'error']);
      expect(log.mock.calls).toEqual([[p.log, boom]]);
      log.mockRestore();
    });

    it(`${p.name}: a cancelled open stays silent`, async () => {
      vi.doMock(p.path, () => ({ [p.key]: p.mod }));
      p.mod.mockReset();
      p.mod.mockImplementation(() => {
        throw new Error('open broke');
      });
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { order, opts } = recorder();
      p.open(fakeDoc, new FakeEl('div') as never, opts).close();
      await settle();
      await settle();
      expect(p.mod).not.toHaveBeenCalled();
      expect(order).toEqual([]);
      expect(log).not.toHaveBeenCalled();
      p.mod.mockReset();
      log.mockRestore();
    });
  }

  for (const p of panels) {
    it(`${p.name}: a failed load recovers and logs nothing`, async () => {
      p.mod.mockReset();
      vi.resetModules();
      vi.doMock(p.path, () => {
        throw new Error('chunk failed');
      });
      const fresh = await import('./TitleScene');
      const log = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { order, opts } = recorder();
      (fresh[p.name] as Lazy)(fakeDoc, new FakeEl('div') as never, opts);
      await vi.waitFor(() => expect(order).toEqual(['close', 'error']));
      await settle();
      expect(order).toEqual(['close', 'error']);
      expect(p.mod).not.toHaveBeenCalled();
      expect(log).not.toHaveBeenCalled();
      log.mockRestore();
      vi.doUnmock(p.path);
    });
  }
});
