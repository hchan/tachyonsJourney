import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MiniGameInit } from '../../../story/types';
import { EINSTEIN_LINES, MAX_TOKENS, ROUNDS } from '../../../core/ratio';
import { ratioBalancesLine, ratioCountsLine } from '../../../story/miniGameLines';

const sparkle = vi.hoisted(() => vi.fn());
vi.mock('../winSparkle', () => ({ winSparkle: sparkle }));
vi.mock('phaser', async () => (await import('../testing/sceneHarness')).phaserMock());

const { createSceneHarness } = await import('../testing/sceneHarness');
const { RatioMixerGame, STANDALONE_INIT } = await import('./RatioMixerGame');
const { ch09 } = await import('../../../story/chapters/ch09-smartest-man');

const init = {
  chapterId: 'ch09-smartest-man',
  spec: {
    id: 'ch09.game',
    family: 'ratio-mixer',
    mission: 'Mix',
    howToPlay: 'Mix 2 : 5',
    hint: 'Go slowly.',
  },
  difficulty: 'normal',
  reducedMotion: true,
  seed: 1,
} as MiniGameInit;

let h: ReturnType<typeof createSceneHarness<InstanceType<typeof RatioMixerGame>>>;
afterEach(() => {
  h?.restore();
  sparkle.mockClear();
});

function start(): void {
  h = createSceneHarness(RatioMixerGame, { init });
  h.create();
}

/** A wrong, non-empty mix, mixed once (a free first miss when this attempt's free try is unspent). */
function tapWrong(): void {
  h.scene.input.keyboard?.emit('keydown-M');
  h.scene.input.keyboard?.emit('keydown-E');
  h.scene.input.keyboard?.emit('keydown-ENTER');
}
/** Spends the free first miss if needed, then misses for real (the mix is kept: 1 : 1). */
function wrongMix(): void {
  tapWrong();
  // A free miss shows no panel; mix again so the miss counts and the panel opens.
  if (h.panelButton('Try again')?.hidden !== false) h.scene.input.keyboard?.emit('keydown-ENTER');
}

describe('RatioMixerGame held keys', () => {
  it('a held Enter mixes once; held step keys keep stepping', () => {
    start();
    const kb = h.scene.input.keyboard;
    kb?.emit('keydown-M', { repeat: true });
    kb?.emit('keydown-M', { repeat: true });
    kb?.emit('keydown-E', { repeat: true });
    expect(h.scene['mix']).toEqual({ matter: 2, energy: 1 });
    const check = vi.spyOn(h.scene as unknown as { check(): void }, 'check');
    kb?.emit('keydown-ENTER', { repeat: false });
    kb?.emit('keydown-ENTER', { repeat: true });
    kb?.emit('keydown-ENTER', { repeat: true });
    expect(check).toHaveBeenCalledTimes(1);
  });
});

describe('RatioMixerGame keys held on a mixer button', () => {
  const LABELS = ['+ Dark matter', '- Dark matter', '+ Dark energy', '- Dark energy', 'Mix it'];

  /** Runs the button's keydown listeners; says whether the default action was cancelled. */
  function cancelled(label: string, key: string, repeat: boolean): boolean {
    let prevented = false;
    const b = h.panelButton(label) as unknown as {
      listeners: Record<string, ((e: unknown) => void)[] | undefined>;
    };
    const e = { key, repeat, preventDefault: () => (prevented = true) };
    for (const fn of b.listeners.keydown ?? []) fn(e);
    return prevented;
  }

  it('cancels a repeat Enter or Space keydown, and nothing else', () => {
    start();
    for (const label of LABELS) {
      for (const key of ['Enter', ' ']) {
        expect(cancelled(label, key, true), `${label} repeat ${key}`).toBe(true);
        expect(cancelled(label, key, false), `${label} fresh ${key}`).toBe(false);
      }
      expect(cancelled(label, 'Tab', true), `${label} repeat Tab`).toBe(false);
    }
  });

  for (const key of ['Enter', ' ']) {
    it(`a held ${JSON.stringify(key)} presses + Dark matter once, and a new press again`, () => {
      h = createSceneHarness(RatioMixerGame, { init, browserButtons: true });
      h.create();
      h.press(key, 8);
      expect(h.scene['mix']).toEqual({ matter: 1, energy: 0 });
      h.press(key);
      expect(h.scene['mix']).toEqual({ matter: 2, energy: 0 });
    });
  }
});

describe('RatioMixerGame Enter on a focused button', () => {
  afterEach(() => vi.unstubAllGlobals());
  type Btn = { tag: string; focus(): void };
  const stubButtonClass = () =>
    vi.stubGlobal(
      'HTMLButtonElement',
      class {
        static [Symbol.hasInstance](o: unknown): boolean {
          return (o as { tag?: string } | undefined)?.tag === 'button';
        }
      },
    );
  const failed = () => (h.scene['flow'] as unknown as { failedAttempts: number }).failedAttempts;

  it('changes the pull once and gives no miss when Enter is pressed on a pull button', () => {
    stubButtonClass();
    start();
    const pull = h.panelButton('+ Dark matter') as unknown as Btn;
    pull.focus();
    // Browser: Enter on a focused button clicks it, and Phaser also sees the keydown.
    h.scene.input.keyboard?.emit('keydown-E'); // a non-empty, wrong mix: 0 : 1 would be empty
    h.click(pull as never);
    h.scene.input.keyboard?.emit('keydown-ENTER', { target: pull });
    expect(h.scene['mix']).toEqual({ matter: 1, energy: 1 });
    expect(failed()).toBe(0);
    expect(h.panelButton('Try again')?.hidden).not.toBe(false);
    expect(h.cues).not.toContain('fail');
  });

  it('puts focus on a game control after Retry', () => {
    stubButtonClass();
    start();
    wrongMix();
    h.click(h.panelButton('Try again'));
    const active = (globalThis as unknown as { document: { activeElement: unknown } }).document
      .activeElement;
    expect(active).toBe(h.panelButton('+ Dark matter'));
  });
});

describe('RatioMixerGame aria-keyshortcuts', () => {
  const expected: Record<string, string> = {
    '+ Dark matter': 'M',
    '- Dark matter': 'N',
    '+ Dark energy': 'E',
    '- Dark energy': 'R',
    'Mix it': 'Enter',
  };
  const check = () => {
    for (const [label, keys] of Object.entries(expected)) {
      expect(h.panelButton(label)?.attrs['aria-keyshortcuts']).toBe(keys);
    }
  };
  it('names the bound keys on each control, and again after a restart', () => {
    start();
    check();
    h.shutdown();
    h.create();
    check();
  });
});

describe('RatioMixerGame free first miss', () => {
  const failed = () => (h.scene['flow'] as unknown as { failedAttempts: number }).failedAttempts;
  const msg = () => (h.scene['msg'] as unknown as { textContent: string }).textContent;
  it('first miss only hints, the second misses, and Retry restores the free try', () => {
    start();
    tapWrong();
    expect(msg()).toBe(
      'Too much dark matter, so the pull wins. Take a little away, or add some dark energy.',
    );
    expect(h.scene['mix']).toEqual({ matter: 1, energy: 1 });
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    expect(failed()).toBe(0);
    expect(h.cues).not.toContain('fail');
    h.scene.input.keyboard?.emit('keydown-ENTER');
    expect(failed()).toBe(1);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    h.click(h.panelButton('Try again'));
    tapWrong();
    expect(failed()).toBe(1);
    expect(h.panelButton('Try again')?.hidden ?? true).toBe(true);
    h.scene.input.keyboard?.emit('keydown-ENTER');
    expect(failed()).toBe(2);
  });
});

describe('RatioMixerGame', () => {
  it('has exactly one button named Hint, the shared one', () => {
    start();
    const body = (
      document as unknown as { body: { all(): { tag: string; textContent: string }[] } }
    ).body;
    const hints = body.all().filter((n) => n.tag === 'button' && n.textContent === 'Hint');
    expect(hints).toHaveLength(1);
  });

  it('ignores keys while the miss panel is open, so Enter on Retry adds no miss', () => {
    start();
    wrongMix();
    const failed = () => (h.scene['flow'] as unknown as { failedAttempts: number }).failedAttempts;
    expect(failed()).toBe(1);
    h.scene.input.keyboard?.emit('keydown-ENTER');
    h.scene.input.keyboard?.emit('keydown-M');
    expect(failed()).toBe(1);
    expect(h.scene['mix']).toEqual({ matter: 1, energy: 1 });
  });

  it('has no own retry or skip, and shows the shared panel on a miss', () => {
    start();
    expect(h.panelButton('Start again')).toBeUndefined();
    expect(h.panelButton('Skip')).toBeUndefined();
    expect(h.panelButton('Try again')).toBeUndefined();
    wrongMix();
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(h.panelButton('Skip for now')?.hidden).toBe(true);
  });

  it('hides the controls while the miss panel is open and restores them on Retry', () => {
    start();
    const controls = () => h.scene['controls'] as unknown as { hidden: boolean };
    expect(controls().hidden).toBeFalsy();
    wrongMix();
    expect(controls().hidden).toBe(true);
    h.click(h.panelButton('Try again'));
    expect(controls().hidden).toBe(false);
  });

  it('offers Skip from the second miss, and Retry clears the mix', () => {
    start();
    wrongMix();
    h.click(h.panelButton('Try again'));
    wrongMix();
    wrongMix();
    expect(h.panelButton('Skip for now')?.hidden).toBe(false);
    h.click(h.panelButton('Skip for now'));
    expect(h.results.at(-1)?.outcome).toBe('skipped');
  });

  it('shuts down without leaving DOM, listeners or tweens behind', () => {
    start();
    wrongMix();
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
    expect((h.scene.input.keyboard as unknown as { listenerCount(): number }).listenerCount()).toBe(
      0,
    );
  });

  const press = (key: string, n: number) => {
    for (let i = 0; i < n; i++) h.scene.input.keyboard?.emit(key);
  };

  it('does not win on the first balance, and moves to round 2', () => {
    start();
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 1);
    expect(h.results).toHaveLength(0);
    expect(h.scene['mix']).toEqual({ matter: 0, energy: 0 });
    expect((h.scene['counts'] as unknown as { textContent: string }).textContent).toMatch(
      /Round 2 of 2/,
    );
  });

  it('wins on 4:10 in round 2 and says the scaling line; 2:5 again is a miss', () => {
    start();
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 1);
    const say = vi.spyOn(h.scene as unknown as { say(t: string): void }, 'say');
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 2); // the first miss is free; the second opens the panel
    expect(h.results).toHaveLength(0);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    h.click(h.panelButton('Try again'));
    expect((h.scene['msg'] as unknown as { textContent: string }).textContent).toBe(
      'Try 4 dark matter and 10 dark energy.',
    );
    press('keydown-M', 4);
    press('keydown-E', 10);
    press('keydown-ENTER', 1);
    expect(say).toHaveBeenCalledWith(
      'Twice as much of each still balances in this game. In real space, the push of dark energy is winning.',
    );
    expect(h.results.at(-1)?.outcome).toBe('won');
  });

  it('uses the same mission and howToPlay as the ch09 story', () => {
    const spec = ch09.miniGame;
    expect(STANDALONE_INIT.spec.howToPlay).toBe(spec?.howToPlay);
    expect(STANDALONE_INIT.spec.mission).toBe(spec?.mission);
    expect(spec?.howToPlay).toBe(
      'Add 2 dark matter for every 5 dark energy, then tap Mix it. Keys: M adds dark matter and N takes one away, E adds dark energy and R takes one away, Enter mixes.',
    );
    expect(spec?.mission).toBe(
      'Mix pull and push to match the real universe: 2 parts dark matter for every 5 parts dark energy.',
    );
  });

  it('moves the game rule into the mixer help text, leaving only the real-mix fact card', () => {
    start();
    type N = { attrs: Record<string, string>; textContent: string; children: N[] };
    const find = (n: N): N | undefined =>
      'data-ratio-rule' in n.attrs ? n : n.children.map(find).find(Boolean);
    const rule = find(h.scene['root'] as unknown as N);
    expect(rule?.textContent).toBe(
      'In the real universe, dark matter to dark energy is close to 2 : 5. The balancing is a rule we made up for this game.',
    );
    const ids = ch09.facts.map((f) => f.id);
    expect(ids).not.toContain('ch09.fact.ratio-game');
    expect(ch09.facts.find((f) => f.id === 'ch09.fact.ratio-real')?.tag).toBe('established');
    expect(ch09.facts.find((f) => f.id === 'ch09.fact.ratio')).toBeUndefined();
    const stepIds = ch09.steps.flatMap((s) => (s.kind === 'facts' ? s.factIds : []));
    expect(stepIds).not.toContain('ch09.fact.ratio-game');
    expect(stepIds).toContain('ch09.fact.ratio-real');
  });
});

describe('RatioMixerGame message position', () => {
  it('starts the message below the mission line and Hint button', async () => {
    start();
    const { MISSION_CLEAR } = await import('../MiniGameScene');
    type N = { attrs: Record<string, string>; style: Record<string, string>; children: N[] };
    const find = (n: N): N | undefined =>
      n.attrs['aria-live'] === 'polite' ? n : n.children.map(find).find(Boolean);
    const msg = find(h.scene['root'] as unknown as N);
    // The message sits in a column that starts at the mission clearance, not in the top 12px.
    type P = N & { parentElement?: P };
    const column = (msg as P | undefined)?.parentElement?.parentElement;
    expect(column?.style.cssText).toContain(`top:${MISSION_CLEAR}`);
    expect(column?.style.cssText).not.toContain('top:12px');
  });
});

describe('RatioMixerGame layout at large text', () => {
  interface N {
    tag: string;
    attrs: Record<string, string>;
    style: Record<string, string>;
    textContent: string;
    children: N[];
    parentElement: N | null;
    hidden?: boolean;
    clientHeight?: number;
    offsetTop?: number;
    scrollTop?: number;
  }
  let observers: { fire(): void; targets: unknown[]; disconnected: boolean }[] = [];
  afterEach(() => {
    vi.unstubAllGlobals();
    observers = [];
  });

  /** Starts with a ResizeObserver that the test fires, and a 40px message font. */
  function startMeasured(): { root: N; top: N; controls: N; msg: N; notes: N } {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        targets: unknown[] = [];
        disconnected = false;
        constructor(private readonly cb: () => void) {
          observers.push(this);
        }
        observe(el: unknown): void {
          this.targets.push(el);
        }
        disconnect(): void {
          this.disconnected = true;
        }
        fire(): void {
          this.cb();
        }
      },
    );
    vi.stubGlobal('getComputedStyle', () => ({ fontSize: '40px' }));
    start();
    const root = h.scene['root'] as unknown as N;
    const msg = h.scene['msg'] as unknown as N;
    const top = msg.parentElement!.parentElement!;
    const controls = h.scene['controls'] as unknown as N;
    const find = (n: N): N | undefined =>
      'data-ratio-rule' in n.attrs ? n : n.children.map(find).find(Boolean);
    const notes = find(root)!.parentElement!;
    return { root, top, controls, msg, notes };
  }
  const inside = (node: N, box: N): boolean => {
    for (let n: N | null = node; n; n = n.parentElement) if (n === box) return true;
    return false;
  };

  it('is a column: the top block takes what is left and scrolls, the controls keep their height', () => {
    const { root, top, controls } = startMeasured();
    expect(root.style.cssText).toContain('display:flex');
    expect(root.style.cssText).toContain('flex-direction:column');
    // Controls that are taller than the column run off the top, never off the bottom of the screen.
    expect(root.style.cssText).toContain('justify-content:flex-end');
    expect(root.children).toEqual([top, controls]);
    expect(top.style.cssText).toContain('flex:1 1 0');
    expect(top.style.cssText).toContain('min-height:0');
    expect(top.style.cssText).toContain('overflow:hidden auto');
    expect(top.style.cssText).not.toContain('absolute');
    expect(controls.style.cssText).toContain('flex:none');
    expect(controls.style.cssText).not.toContain('absolute');
  });

  it('moves the notes into the scrolling block when it is too short, and back when it is not', () => {
    const { top, controls, notes } = startMeasured();
    const counts = h.scene['counts'] as unknown as N;
    const mix = h.panelButton('Mix it') as unknown as N;
    top.clientHeight = 90;
    observers[0]!.fire();
    expect(inside(notes, top)).toBe(true);
    expect(inside(counts, controls)).toBe(true);
    expect(inside(mix, controls)).toBe(true);
    top.clientHeight = 300;
    observers[0]!.fire();
    expect(inside(notes, controls)).toBe(true);
    // Straight after the counts, above the buttons: where they have always been.
    expect(notes.parentElement!.children).toEqual([counts, notes]);
    expect(controls.children[0]).toBe(notes.parentElement);
  });

  it('leaves the notes with the controls while the miss panel hides them', () => {
    const { top, controls, notes } = startMeasured();
    top.clientHeight = 90;
    wrongMix();
    expect(controls.hidden).toBe(true);
    observers[0]!.fire();
    expect(inside(notes, controls)).toBe(true);
  });

  it('scrolls a new message into view at once, without moving focus', () => {
    const { top, msg } = startMeasured();
    msg.offsetTop = 120;
    const active = () => (document as unknown as { activeElement: unknown }).activeElement;
    const before = active();
    tapWrong();
    expect(msg.textContent).toMatch(/Too much dark matter/);
    expect(top.scrollTop).toBe(120);
    expect(active()).toBe(before);
  });

  it('lifts the controls clear of the Privacy link, only when a button would sit under it', () => {
    const { controls } = startMeasured();
    const rect = (left: number, top: number, width: number, height: number) => () => ({
      left,
      top,
      width,
      height,
    });
    const link = { getBoundingClientRect: rect(900, 500, 100, 50) };
    (document as unknown as { getElementById(id: string): unknown }).getElementById = (id) =>
      id === 'privacy-link' ? link : null;
    const mix = h.panelButton('Mix it') as unknown as {
      getBoundingClientRect(): { left: number; top: number; width: number; height: number };
    };
    mix.getBoundingClientRect = rect(850, 480, 90, 60);
    observers[0]!.fire();
    // 40px of overlap (button bottom 540, link top 500) and a 4px gap.
    expect(controls.style['paddingBottom']).toBe('44px');
    mix.getBoundingClientRect = rect(600, 480, 90, 60);
    observers[0]!.fire();
    expect(controls.style['paddingBottom']).toBe('0px');
  });

  /** A short window at the largest text: no room for the message, and a 3 line mission line. */
  function noRoom(): { root: N; top: N; controls: N; buttons: N[]; row: N; counts: N } {
    const { root, top, controls } = startMeasured();
    const frame = root.parentElement!;
    const mission = frame.children.find((n) => 'data-mission' in n.attrs)!;
    Object.assign(mission, { offsetTop: 48, offsetHeight: 114 });
    Object.assign(root, { offsetTop: 192 });
    const labels = ['+ Dark matter', '- Dark matter', '+ Dark energy', '- Dark energy', 'Mix it'];
    const buttons = labels.map((l) => h.panelButton(l) as unknown as N);
    const counts = h.scene['counts'] as unknown as N;
    top.clientHeight = 0;
    observers.at(-1)!.fire();
    return { root, top, controls, buttons, row: buttons[0]!.parentElement!, counts };
  }

  it('makes room for the message when the controls leave none for two lines', () => {
    const { top, controls, buttons, row, counts } = noRoom();
    // The column starts under the mission line itself and runs a little further down.
    expect(top.style['marginTop']).toBe('-30px');
    expect(controls.style['marginBottom']).toBe('-8px');
    expect(counts.style.cssText).toContain('margin:0 auto;');
    // One row of buttons that keep their text size and stay at least 44px; labels may wrap.
    expect(row.style.cssText).toContain('display:flex');
    expect(row.style.cssText).toContain('flex-wrap:wrap');
    for (const b of buttons) {
      expect(b.parentElement).toBe(row);
      expect(b.style.cssText).toContain('flex:1 1 0');
      expect(b.style.cssText).toContain('min-width:min-content');
      expect(b.style.cssText).toContain('min-height:44px');
      expect(b.style.cssText).toContain('font:inherit');
    }
  });

  it('puts the usual layout back when there is room again', () => {
    const { top, controls, buttons, row, counts } = noRoom();
    top.clientHeight = 80; // two lines of a 40px font need 96px
    observers[0]!.fire();
    expect(row.style.cssText).toContain('display:flex');
    top.clientHeight = 96;
    observers[0]!.fire();
    expect(top.style['marginTop']).toBe('');
    expect(controls.style['marginBottom']).toBe('');
    expect(counts.style.cssText).toBe('margin:0 auto 6px;max-width:640px;');
    expect(row.style.cssText).toBe('');
    for (const b of buttons) {
      expect(b.style.cssText).toContain('margin:4px;padding:10px 16px');
      expect(b.style.cssText).not.toContain('flex');
    }
  });

  it('keeps the one row of buttons to the left of the Privacy link', () => {
    const { top, row } = noRoom();
    const rect = (left: number, width: number) => () => ({ left, top: 320, width, height: 40 });
    const link = { getBoundingClientRect: rect(557, 75) };
    (document as unknown as { getElementById(id: string): unknown }).getElementById = (id) =>
      id === 'privacy-link' ? link : null;
    Object.assign(row, { getBoundingClientRect: rect(0, 640) });
    observers[0]!.fire();
    expect(row.style['paddingRight']).toBe('87px');
    top.clientHeight = 300;
    observers[0]!.fire();
    expect(row.style['paddingRight'] ?? '').toBe('');
  });

  it('leaves the usual layout under the miss panel, and makes room again after two restarts', () => {
    const { top, row, controls } = noRoom();
    wrongMix();
    expect(controls.hidden).toBe(true);
    observers[0]!.fire(); // hiding the controls hides the counts, which are watched
    expect(top.style['marginTop']).toBe('');
    expect(row.style.cssText ?? '').toBe('');
    for (let i = 0; i < 2; i++) {
      h.shutdown();
      h.create();
    }
    expect(observers.map((o) => o.disconnected)).toEqual([true, true, false]);
    const again = h.scene['msg'] as unknown as N;
    again.parentElement!.parentElement!.clientHeight = 0;
    observers.at(-1)!.fire();
    const mix = h.panelButton('Mix it') as unknown as N;
    expect(mix.parentElement!.style.cssText).toContain('display:flex');
  });

  it('watches the column, the counts and the page, and stops watching on shutdown', () => {
    const { root } = startMeasured();
    expect(observers).toHaveLength(1);
    expect(observers[0]!.targets).toEqual([root, h.scene['counts'], document.body]);
    expect(observers[0]!.disconnected).toBe(false);
    h.shutdown();
    expect(observers[0]!.disconnected).toBe(true);
  });

  /**
   * A window so short that even the squeezed controls run up over the mission line: the column
   * starts at 192, the mission ends at 162 and the controls start at 192 - 82 = 110.
   */
  function covered(): ReturnType<typeof noRoom> & { frame: N; mission: N } {
    const parts = noRoom();
    const frame = parts.root.parentElement!;
    const mission = frame.children.find((n) => 'data-mission' in n.attrs)!;
    const hint = frame.children.find((n) => 'data-hint-button' in n.attrs)!;
    Object.assign(hint, { offsetTop: 16, offsetHeight: 66 });
    Object.assign(parts.controls, { offsetTop: -82 });
    observers.at(-1)!.fire();
    return { ...parts, frame, mission };
  }

  it('puts the mission in the scrolling block when the controls would cover it', () => {
    const { root, top, controls, mission, buttons, counts } = covered();
    const msg = h.scene['msg'] as unknown as N;
    expect(inside(mission, top)).toBe(true);
    // Read in order: the mission, then the message.
    const at = (n: N): number => top.children.findIndex((c) => inside(n, c));
    expect(at(mission)).toBeLessThan(at(msg));
    expect(mission.style.cssText).toContain('position:static');
    // The column starts under the Hint button, clear of its focus ring.
    expect(root.style['top']).toBe('88px');
    expect(top.style['marginTop']).toBe('');
    // Room at the sides for the ring of the scrolling block itself.
    expect(top.style['marginLeft']).toBe('6px');
    expect(top.style['marginRight']).toBe('6px');
    // The counts and buttons stay out of the scrolling block, the buttons at least 44px.
    expect(inside(counts, controls)).toBe(true);
    for (const b of buttons) {
      expect(inside(b, controls)).toBe(true);
      expect(b.style.cssText).toContain('min-height:44px');
      expect(b.style.cssText).toContain('font-size:');
    }
  });

  it('opens on the mission, then scrolls to each new message', () => {
    const { top } = covered();
    const msg = h.scene['msg'] as unknown as N;
    msg.offsetTop = 120;
    observers[0]!.fire();
    expect(top.scrollTop).toBe(0);
    tapWrong();
    expect(msg.textContent).toMatch(/Too much dark matter/);
    expect(top.scrollTop).toBe(120);
  });

  it('keeps focus on the mission line while it lays out again', () => {
    const { mission } = covered();
    const node = mission as unknown as HTMLElement;
    node.focus();
    const focus = vi.spyOn(node, 'focus');
    observers[0]!.fire();
    expect(focus).toHaveBeenCalled();
  });

  it('gives the mission its own place back when there is room again', async () => {
    const { MISSION_CLEAR } = await import('../MiniGameScene');
    const { root, frame, controls, mission, top } = covered();
    Object.assign(controls, { offsetTop: 74 });
    observers[0]!.fire();
    expect(mission.parentElement).toBe(frame);
    expect(mission.style.cssText).toContain('position:absolute');
    expect(mission.style.cssText).not.toContain('position:static');
    expect(root.style['top']).toBe(MISSION_CLEAR);
    expect(top.style['marginTop']).toBe('-30px');
    expect(top.style['marginLeft']).toBe('');
  });

  it('lets the miss panel take over, and lays out again after Try again', () => {
    const { frame, mission, controls, top } = covered();
    wrongMix();
    expect(controls.hidden).toBe(true);
    observers[0]!.fire();
    expect(mission.parentElement).toBe(frame);
    h.click(h.panelButton('Try again'));
    expect(inside(mission, top)).toBe(true);
  });

  it('lays out again on a win, when Keep going takes the place of Hint', () => {
    const { root } = covered();
    const mix = (matter: number, energy: number): void => {
      for (let i = 0; i < matter; i++) h.scene.input.keyboard?.emit('keydown-M');
      for (let i = 0; i < energy; i++) h.scene.input.keyboard?.emit('keydown-E');
      h.scene.input.keyboard?.emit('keydown-ENTER');
    };
    mix(2, 5);
    mix(4, 10);
    // The Hint button is hidden now, so only the mission's own place (48) counts.
    expect(root.style['top']).toBe('54px');
  });

  it('lays out one frame after a resize, and drops the frame and listener on shutdown', () => {
    const frames = new Map<number, () => void>();
    let next = 0;
    vi.stubGlobal('requestAnimationFrame', (fn: () => void) => {
      frames.set(++next, fn);
      return next;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => void frames.delete(id));
    const { top, notes } = startMeasured();
    const scale = (
      h.scene as unknown as {
        game: { scale: { emit(event: string): void; listenerCount(event: string): number } };
      }
    ).game.scale;
    top.clientHeight = 90;
    observers[0]!.fire();
    scale.emit('resize');
    // Two resizes, one queued frame, and nothing moved yet.
    expect(frames.size).toBe(1);
    expect(inside(notes, top)).toBe(false);
    [...frames.values()][0]!();
    expect(inside(notes, top)).toBe(true);

    // The stage frame listens too: the count must not grow over two restarts.
    const listening = scale.listenerCount('resize');
    for (let i = 0; i < 2; i++) {
      scale.emit('resize');
      h.shutdown();
      expect(scale.listenerCount('resize')).toBe(0);
      h.create();
      expect(scale.listenerCount('resize')).toBe(listening);
    }
    frames.clear();
    scale.emit('resize');
    expect(frames.size).toBe(1);
    h.shutdown();
    expect(frames.size).toBe(0);
  });
});

describe('RatioMixerGame live reduced motion', () => {
  it('snaps the lean tween when reduced motion turns on, and OFF restarts nothing', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(RatioMixerGame, { init: { ...init, reducedMotion: false } });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    h.scene.input.keyboard?.emit('keydown-M');
    expect(h.tweens.length).toBeGreaterThan(0);
    const tweens = h.tweens.length;
    const shown = (h.scene as unknown as { shown: { lean: number } }).shown;
    expect(shown.lean).toBe(0);
    bus.emit('changedata-reducedMotion', undefined, true);
    expect(h.killedTweenTargets.at(-1)).toBe(shown);
    expect(shown.lean).not.toBe(0);
    bus.emit('changedata-reducedMotion', undefined, false);
    expect(h.tweens).toHaveLength(tweens);
  });
});

describe('RatioMixerGame complete shutdown and restart', () => {
  const live = (list: { removed?: boolean }[]) => list.filter((t) => !t.removed).length;
  const counts = () => ({
    timers: live(h.timers),
    tweens: live(h.tweens),
    sceneListeners: h.sceneListeners(),
    keys: (h.scene.input.keyboard as unknown as { listenerCount(): number }).listenerCount(),
  });

  it('shutdown mid-lean-tween leaves no timers, tweens or scene listeners', () => {
    h = createSceneHarness(RatioMixerGame, { init: { ...init, reducedMotion: false } });
    h.create();
    h.scene.input.keyboard?.emit('keydown-M'); // starts the lean tween
    expect(live(h.tweens)).toBeGreaterThan(0);
    h.shutdown();
    expect(live(h.timers)).toBe(0);
    expect(live(h.tweens)).toBe(0);
    expect(h.sceneListeners()).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    expect(h.windowListeners()).toBe(0);
  });

  it('start twice more with the same live counts each time', () => {
    h = createSceneHarness(RatioMixerGame, { init: { ...init, reducedMotion: false } });
    h.create();
    // The harness's own minigame-finish listener goes on the first shutdown, so count from the
    // first restart on.
    h.shutdown();
    h.create();
    h.scene.input.keyboard?.emit('keydown-M');
    const first = counts();
    const dom = h.liveDomNodes();
    for (let i = 0; i < 2; i++) {
      h.shutdown();
      h.create();
      h.scene.input.keyboard?.emit('keydown-M');
      expect(counts()).toEqual(first);
      expect(h.liveDomNodes()).toBe(dom);
    }
  });
});

describe('RatioMixerGame reduced-motion listener across restart', () => {
  it('leaves exactly one registry listener after shutdown, init and create again', async () => {
    const { FakeEmitter } = await import('../testing/sceneHarness');
    h = createSceneHarness(RatioMixerGame, { init });
    const bus = new FakeEmitter();
    (h.scene as unknown as { registry: Record<string, unknown> }).registry.events = bus;
    h.create();
    expect(bus.listenerCount()).toBe(1);
    h.shutdown();
    expect(bus.listenerCount()).toBe(0);
    h.create();
    expect(bus.listenerCount()).toBe(1);
  });

  it('posts one Einstein line per mood change and leaves nothing behind', () => {
    start();
    const el = h.scene['msg'] as unknown as { textContent: string };
    expect(el.textContent).toBe('Mix 2 : 5');
    const posts: string[] = [];
    let last = el?.textContent ?? '';
    const watch = (key: string, n: number) => {
      for (let i = 0; i < n; i++) {
        h.scene.input.keyboard?.emit(key);
        if (el && el.textContent !== last) posts.push((last = el.textContent));
      }
    };
    watch('keydown-E', 5); // 0:1..0:5, still puzzled: no post
    expect(posts).toEqual([]);
    watch('keydown-M', 2); // 2:5 content, passing 1:5 (puzzled, no change)
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatch(/content/);
    watch('keydown-N', 2);
    expect(el?.textContent).toMatch(/puzzled/);
    h.shutdown();
    expect(h.liveDomNodes()).toBe(0);
  });
});

describe('RatioMixerGame win sparkle', () => {
  const press = (key: string, n: number) => {
    for (let i = 0; i < n; i++) h.scene.input.keyboard?.emit(key);
  };
  const round1 = () => {
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 1);
  };
  const round2 = () => {
    press('keydown-M', 4);
    press('keydown-E', 10);
    press('keydown-ENTER', 1);
  };

  it('sparkles once at the centre when the last round is won, not on round 1', () => {
    start();
    round1();
    expect(sparkle).not.toHaveBeenCalled();
    round2();
    expect(h.results.at(-1)?.outcome).toBe('won');
    expect(sparkle).toHaveBeenCalledTimes(1);
    expect(sparkle.mock.calls[0]?.slice(1)).toEqual([640, 410, true]);
  });

  it('does not sparkle on a wrong mix', () => {
    start();
    wrongMix();
    expect(sparkle).not.toHaveBeenCalled();
  });

  it('passes reducedMotion false through when motion is on', () => {
    h = createSceneHarness(RatioMixerGame, { init: { ...init, reducedMotion: false } });
    h.create();
    round1();
    round2();
    expect(sparkle.mock.calls[0]?.[3]).toBe(false);
  });
});

describe('RatioMixerGame high contrast', () => {
  type Call = { m: string; a: unknown[] };
  function frame(hc: boolean, tokens = false): Call[] {
    const calls: Call[] = [];
    const proxy: unknown = new Proxy(() => proxy, {
      get: (_t, m) =>
        m === 'then'
          ? undefined
          : (...a: unknown[]) => {
              calls.push({ m: String(m), a });
              return proxy;
            },
    });
    h = createSceneHarness(RatioMixerGame, { init });
    const doc = document as unknown as { documentElement: unknown };
    const before = doc.documentElement;
    doc.documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    try {
      (h.scene as unknown as { add: Record<string, unknown> }).add.graphics = () => proxy;
      h.create();
      if (tokens) {
        h.scene['mix'] = { matter: 1, energy: 1 };
        calls.length = 0;
        h.scene['draw']();
      }
      h.shutdown();
    } finally {
      doc.documentElement = before;
    }
    return calls;
  }

  /** The calls baked into one picture: those since the picture made before it. */
  function painted(calls: Call[], name: string): Call[] {
    let from = 0;
    for (const [i, c] of calls.entries()) {
      if (c.m !== 'generateTexture') continue;
      if (String(c.a[0]).endsWith(name)) return calls.slice(from, i);
      from = i + 1;
    }
    return [];
  }

  it('draws a white opaque 4 px base ring and an opaque fill when on', () => {
    const calls = frame(true);
    const ring = painted(calls, 'ratio-ring');
    expect(ring.filter((c) => c.m === 'lineStyle')).toEqual([
      { m: 'lineStyle', a: [4, 0xffffff, 1] },
    ]);
    // All 24 dashes, each one stroked, on the balanced radius.
    const arcs = ring.filter((c) => c.m === 'arc').map((c) => c.a as number[]);
    expect(arcs).toHaveLength(24);
    arcs.forEach(([x, y, r, from, to], i) => {
      expect([x, y, r]).toEqual([0, 0, 88]);
      expect(from).toBeCloseTo((i / 24) * Math.PI * 2);
      expect(to! - from!).toBeCloseTo(0.16);
    });
    expect(ring.filter((c) => c.m === 'strokePath')).toHaveLength(24);
    const fill = calls.find(
      (c) => c.m === 'fillStyle' && [0xdd9944, 0x66cc88, 0x5577dd].includes(c.a[0] as number),
    );
    expect(fill?.a[1]).toBe(1);
  });

  it('draws matter as a filled white dot and energy as a white 3 px ring when on', () => {
    const calls = frame(true, true);
    expect(calls.some((c) => c.m === 'fillStyle' && c.a[0] === 0x8aa6ff)).toBe(false);
    expect(calls.some((c) => c.m === 'fillStyle' && c.a[0] === 0xffb24a)).toBe(false);
    const dotAt = calls.findIndex((c) => c.m === 'fillCircle' && c.a[2] === 9);
    expect(calls[dotAt - 1]).toEqual({ m: 'fillStyle', a: [0xffffff, 1] });
    const ringAt = calls.findIndex((c) => c.m === 'strokeCircle' && c.a[2] === 8);
    expect(calls[ringAt - 1]).toEqual({ m: 'lineStyle', a: [3, 0xffffff, 1] });
  });

  it('paints filled matter beads and hollow energy rings in colour when off', () => {
    const calls = frame(false, true);
    const bead = calls.findIndex((c) => c.m === 'fillCircle' && c.a[2] === 10);
    expect(calls[bead - 1]).toEqual({ m: 'fillStyle', a: [0x8aa6ff, 1] });
    const ring = calls.findIndex((c) => c.m === 'strokeCircle' && c.a[2] === 8);
    expect(calls[ring - 1]).toEqual({ m: 'lineStyle', a: [5, 0xffb24a, 1] });
  });

  it('bakes plain white arrows and no soft shading when on', () => {
    const on = frame(true, true);
    const off = frame(false, true);
    expect(on.some((c) => c.m === 'generateTexture')).toBe(true);
    // Filled rounded rectangles are the coloured trays of the soft drawing.
    expect(on.some((c) => c.m === 'fillRoundedRect')).toBe(false);
    expect(off.some((c) => c.m === 'fillRoundedRect')).toBe(true);
    /** The fill of each arrow picture, baked when the scene is created. */
    const arrowFills = (hc: boolean): unknown[] => {
      const calls = frame(hc);
      let from = 0;
      return calls.flatMap((c, i) => {
        if (c.m !== 'generateTexture') return [];
        const painted = calls.slice(from, i);
        from = i + 1;
        if (!String(c.a[0]).includes('ratio-arrow-')) return [];
        return [painted.find((p) => p.m === 'fillStyle')?.a[0]];
      });
    };
    expect(arrowFills(true)).toEqual(Array(6).fill(0xffffff));
    expect(arrowFills(false)).toEqual(Array(6).fill(0x8aa6ff));
  });
});

describe('RatioMixerGame drawing', () => {
  interface Img {
    key: string;
    x: number;
    y: number;
    scale: number;
    visible: boolean;
    alpha: number;
  }
  type Point = { x: number; y: number };
  let images: Img[] = [];
  /** The shape now painted on each texture that was made from a polygon. */
  let shapes = new Map<string, Point[]>();

  function startDrawn(): void {
    images = [];
    shapes = new Map();
    h = createSceneHarness(RatioMixerGame, { init });
    const add = (h.scene as unknown as { add: Record<string, unknown> }).add;
    add.graphics = () => {
      let points: Point[] = [];
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'fillPoints') points = a[0] as Point[];
                if (m === 'generateTexture') shapes.set(a[0] as string, points);
                return g;
              },
      });
      return g;
    };
    add.image = (x: number, y: number, key: string) => {
      const img = { key, x, y, scale: 1, visible: true, alpha: 1 };
      const set = (change: Partial<Img>) => Object.assign(img, change);
      const image = Object.assign(img, {
        setPosition: (px: number, py: number) => set({ x: px, y: py }),
        setScale: (scale: number) => set({ scale }),
        setVisible: (visible: boolean) => set({ visible }),
        setAlpha: (alpha: number) => set({ alpha }),
        setDisplayOrigin: () => img,
        setTexture: () => img,
        destroy: () => undefined,
      });
      images.push(image);
      return image;
    };
    h.create();
  }
  const named = (name: string): Img[] => images.filter((i) => i.key.endsWith(`ratio-${name}`));
  const one = (name: string): Img => {
    const found = named(name);
    expect(found).toHaveLength(1);
    return found[0]!;
  };
  const press = (key: string, n: number) => {
    for (let i = 0; i < n; i++) h.scene.input.keyboard?.emit(key);
  };

  /** A 1280x720 page: the words end at `wordsEnd`, the controls start at `controlsTop`. */
  function layOut(wordsEnd: number, controlsTop: number): void {
    type N = { getBoundingClientRect(): object; parentElement: N };
    const rect = (top: number, height: number) => () => ({ left: 0, top, width: 1280, height });
    const msg = h.scene['msg'] as unknown as N;
    const block = msg.parentElement.parentElement;
    const root = h.scene['root'] as unknown as N;
    root.parentElement.getBoundingClientRect = rect(0, 720);
    block.getBoundingClientRect = rect(110, 500);
    msg.getBoundingClientRect = rect(128, wordsEnd - 128);
    (h.scene['controls'] as unknown as N).getBoundingClientRect = rect(controlsTop, 720);
    h.scene['fit']();
  }

  it('keeps the whole drawing between the words and the buttons', () => {
    startDrawn();
    for (const [wordsEnd, controlsTop] of [
      [218, 575],
      [218, 480],
    ] as const) {
      layOut(wordsEnd, controlsTop);
      const universe = one('universe');
      // 128 is half the drawing's height, at full size.
      const half = 128 * one('ring').scale;
      expect(universe.y - half).toBeGreaterThanOrEqual(wordsEnd);
      expect(universe.y + half).toBeLessThanOrEqual(controlsTop);
      expect(universe.alpha).toBe(1);
    }
  });

  it('goes dim behind the words when large text leaves it no room', () => {
    startDrawn();
    layOut(560, 575);
    const shown = images.filter((i) => i.visible);
    expect(shown.map((i) => i.alpha)).toEqual(shown.map(() => 0.25));
  });

  afterEach(() => vi.unstubAllGlobals());

  /** Stands in for the browser telling the game that something under the stage changed. */
  function watchStage() {
    const watches: { cb(): void; target: unknown; options: unknown; off: boolean }[] = [];
    vi.stubGlobal(
      'MutationObserver',
      class {
        private readonly mine: (typeof watches)[number][] = [];
        constructor(private readonly cb: () => void) {}
        observe(target: unknown, options: unknown): void {
          const watch = { cb: this.cb, target, options, off: false };
          this.mine.push(watch);
          watches.push(watch);
        }
        disconnect(): void {
          for (const watch of this.mine) watch.off = true;
        }
        takeRecords(): [] {
          return [];
        }
      },
    );
    /** The game's own watches: the shared base class has others. */
    const hint = () => watches.filter((w) => JSON.stringify(w.options).includes('"childList"'));
    const changed = () => {
      for (const w of hint()) if (!w.off) w.cb();
    };
    return { hint, changed };
  }
  const ring = () => {
    const { x, y, scale, alpha } = one('ring');
    return { x, y, scale, alpha };
  };
  /**
   * Opens the hint on a laid-out page, its panel covering everything from 500px down.
   * Returns where the drawing sat before.
   */
  function openHint(changed: () => void) {
    layOut(218, 575);
    const never = ring();
    h.click(h.panelButton('Hint'));
    type N = { attrs: Record<string, string>; hidden?: boolean; all(): N[] };
    const panel = (document as unknown as { body: N }).body
      .all()
      .find((n) => 'data-attempt-panel' in n.attrs)!;
    Object.assign(panel, {
      getBoundingClientRect: () =>
        panel.hidden
          ? { left: 0, top: 0, width: 0, height: 0 }
          : { left: 0, top: 500, width: 1280, height: 220 },
    });
    changed();
    expect(ring().y + 128 * ring().scale).toBeLessThanOrEqual(500);
    expect(ring()).not.toEqual(never);
    return never;
  }

  it.each(['Close', 'Hint'])(
    'refits when the hint opens, and puts the drawing back when %s closes it',
    (closer) => {
      const { hint, changed } = watchStage();
      startDrawn();
      const stage = (h.scene['root'] as unknown as { parentElement: unknown }).parentElement;
      expect(hint().map((w) => [w.target === stage, w.options])).toEqual([
        [true, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] }],
      ]);
      const never = openHint(changed);
      const above = ring();
      // A new mood line while the hint is open fits the drawing above the panel again.
      press('keydown-M', 2);
      press('keydown-E', 5);
      changed();
      expect(ring()).toEqual(above);
      h.click(h.panelButton(closer));
      changed();
      expect(ring()).toEqual(never);
    },
  );

  it('puts the drawing back, and the sparkle on it, when a win closes the hint', () => {
    const { changed } = watchStage();
    startDrawn();
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 1);
    const never = openHint(changed);
    press('keydown-M', 4);
    press('keydown-E', 10);
    changed();
    sparkle.mockClear();
    press('keydown-ENTER', 1);
    expect(h.results.at(-1)?.outcome).toBe('won');
    expect(sparkle.mock.calls.map((c) => c.slice(1))).toEqual([[never.x, never.y, true]]);
    expect(ring()).toEqual(never);
  });

  it('puts the drawing back after a miss closes the hint and Try again closes the miss', () => {
    const { changed } = watchStage();
    startDrawn();
    const never = openHint(changed);
    wrongMix();
    changed();
    // The miss panel has taken the hint's place, so the drawing stays above it.
    expect(h.panelButton('Close')?.hidden).toBe(true);
    expect(h.panelButton('Try again')?.hidden).toBe(false);
    expect(ring().y + 128 * ring().scale).toBeLessThanOrEqual(500);
    h.click(h.panelButton('Try again'));
    changed();
    expect(ring()).toEqual(never);
  });

  it('stops watching the stage on shutdown, across two restarts', () => {
    const { hint } = watchStage();
    startDrawn();
    const live = () => hint().filter((w) => !w.off);
    for (let run = 0; run < 3; run++) {
      if (run > 0) h.create();
      expect(live()).toHaveLength(1);
      h.shutdown();
      expect(live()).toHaveLength(0);
    }
    expect(hint()).toHaveLength(3);
  });

  it('tells pull, push and balance apart by shape, not only colour', () => {
    startDrawn();
    const arrows = () => images.filter((i) => /ratio-arrow-\d$/.test(i.key) && i.visible);
    /** Above zero: the arrows point away from the universe. */
    const heading = () => {
      const { x, y } = one('universe');
      return arrows().map((a) => {
        // The fourth point is the tip; the first and last are the two corners of the tail.
        const p = shapes.get(a.key)!;
        const dx = p[3]!.x - (p[0]!.x + p[6]!.x) / 2;
        const dy = p[3]!.y - (p[0]!.y + p[6]!.y) / 2;
        return Math.sign(dx * (a.x - x) + dy * (a.y - y));
      });
    };
    expect(arrows()).toHaveLength(0);
    expect(one('balance').visible).toBe(false);
    press('keydown-M', 6);
    press('keydown-E', 5);
    expect(heading()).toEqual([-1, -1, -1, -1, -1, -1]);
    const squeezed = one('universe').scale;
    expect(squeezed).toBeLessThan(1);
    press('keydown-N', 5);
    press('keydown-E', 10);
    expect(heading()).toEqual([1, 1, 1, 1, 1, 1]);
    expect(one('universe').scale).toBeGreaterThan(1);
    press('keydown-M', 5);
    expect(arrows()).toHaveLength(0);
    expect(one('balance').visible).toBe(true);
    expect(one('universe').scale).toBe(1);
  });
});

describe('RatioMixerGame announces the counts', () => {
  type N = { attrs: Record<string, string>; textContent: string; all(): N[] };
  const press = (key: string, n: number) => {
    for (let i = 0; i < n; i++) h.scene.input.keyboard?.emit(key);
  };
  const region = (): N => {
    const body = (document as unknown as { body: N }).body;
    const live = body.all().filter((n) => n.attrs['aria-live'] === 'polite');
    expect(live).toHaveLength(1);
    return live[0]!;
  };
  const heard = () =>
    region()
      .all()
      .map((n) => n.textContent)
      .filter((t) => t !== '');
  const counts = (matter: number, energy: number, round = 1) =>
    ratioCountsLine(matter, energy, MAX_TOKENS, round, ROUNDS.length);
  /** Every textContent write inside the live region from now on (a write can be re-announced). */
  const watchWrites = (): string[] => {
    const writes: string[] = [];
    for (const node of region().all()) {
      let text = node.textContent;
      Object.defineProperty(node, 'textContent', {
        configurable: true,
        get: () => text,
        set: (value: string) => {
          text = value;
          writes.push(value);
        },
      });
    }
    return writes;
  };

  it('keeps only the how-to-play line in the region at the start', () => {
    start();
    expect(heard()).toEqual(['Mix 2 : 5']);
  });

  it('puts the new counts in the one polite region after each change', () => {
    start();
    press('keydown-M', 1);
    expect(heard()).toContain(counts(1, 0));
    press('keydown-E', 1);
    expect(heard()).toContain(counts(1, 1));
    h.click(h.panelButton('- Dark matter'));
    expect(heard()).toContain(counts(0, 1));
    expect(heard()).not.toContain(counts(1, 1));
  });

  it('keeps both the mood line and the counts when one step changes both', () => {
    start();
    press('keydown-E', 5);
    press('keydown-M', 2);
    expect(heard()).toEqual([EINSTEIN_LINES.content, counts(2, 5)]);
  });

  it('writes nothing when a press changes nothing, at zero or at the top', () => {
    start();
    const atZero = watchWrites();
    press('keydown-N', 1);
    press('keydown-R', 1);
    expect(atZero).toEqual([]);
    press('keydown-M', MAX_TOKENS);
    const atTop = watchWrites();
    press('keydown-M', 1);
    expect(atTop).toEqual([]);
  });

  it('gives the cleared counts with the new round and after Retry', () => {
    start();
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 1);
    expect(heard()).toEqual([ratioBalancesLine(4, 10), counts(0, 0, 2)]);
    press('keydown-M', 1);
    press('keydown-E', 1);
    press('keydown-ENTER', 2); // the first miss is free; the second opens the panel
    expect(heard()).toContain(counts(1, 1, 2));
    h.click(h.panelButton('Try again'));
    expect(heard()).toEqual(['Try 4 dark matter and 10 dark energy.', counts(0, 0, 2)]);
  });
});

describe('RatioMixerGame high contrast switched mid-game', () => {
  interface Img {
    key: string;
    x: number;
    y: number;
    scale: number;
    visible: boolean;
    alpha: number;
    destroyed: boolean;
  }
  let images: Img[] = [];
  /** What is painted on each live texture: the calls made on the Graphics that baked it. */
  let textures = new Map<string, string>();

  function startIn(hc: boolean, reducedMotion = true): void {
    images = [];
    textures = new Map();
    h = createSceneHarness(RatioMixerGame, { init: { ...init, reducedMotion } });
    const scene = h.scene as unknown as { add: Record<string, unknown>; textures: unknown };
    scene.textures = {
      exists: (k: string) => textures.has(k),
      remove: (k: string) => textures.delete(k),
    };
    scene.add.graphics = () => {
      const calls: unknown[] = [];
      const g: unknown = new Proxy(() => g, {
        get: (_t, m) =>
          m === 'then'
            ? undefined
            : (...a: unknown[]) => {
                if (m === 'generateTexture') textures.set(a[0] as string, JSON.stringify(calls));
                else if (m !== 'destroy') calls.push([m, a]);
                return g;
              },
      });
      return g;
    };
    scene.add.image = (x: number, y: number, key: string) => {
      const img = { key, x, y, scale: 1, visible: true, alpha: 1, destroyed: false };
      const set = (change: Partial<Img>) => Object.assign(img, change);
      const image = Object.assign(img, {
        setPosition: (px: number, py: number) => set({ x: px, y: py }),
        setScale: (scale: number) => set({ scale }),
        setVisible: (visible: boolean) => set({ visible }),
        setAlpha: (alpha: number) => set({ alpha }),
        setDisplayOrigin: () => img,
        setTexture: () => img,
        destroy: () => set({ destroyed: true }),
      });
      images.push(image);
      return image;
    };
    (document as unknown as { documentElement: unknown }).documentElement = {
      getAttribute: (k: string) => (k === 'data-high-contrast' && hc ? 'true' : null),
    };
    h.create();
  }

  const switchTo = (on: boolean) => h.scene['onHighContrastChange'](on);
  const live = () => images.filter((i) => !i.destroyed);
  /** Every picture, in draw order. A hidden arrow may differ only in where it last was. */
  const look = () =>
    live().map((i) => {
      const paint = textures.get(i.key);
      return i.visible
        ? { key: i.key, x: i.x, y: i.y, scale: i.scale, alpha: i.alpha, paint }
        : { key: i.key, hidden: true, paint: i.key.includes('ratio-arrow-') ? '' : paint };
    });
  const text = (key: 'msg' | 'counts' | 'countsSaid') =>
    (h.scene[key] as unknown as { textContent: string }).textContent;
  /** What a switch must leave alone. */
  const kept = () => ({
    mix: { ...h.scene['mix'] },
    round: h.scene['round'],
    msg: text('msg'),
    counts: text('counts'),
    said: text('countsSaid'),
    focus: (document as unknown as { activeElement: unknown }).activeElement,
    controlsHidden: (h.scene['controls'] as unknown as { hidden?: boolean }).hidden,
    retryHidden: h.panelButton('Try again')?.hidden,
    results: h.results.length,
    cues: [...h.cues],
    tweens: h.tweens.length,
    nodes: h.liveDomNodes(),
  });

  const press = (key: string, n: number) => {
    for (let i = 0; i < n; i++) h.scene.input.keyboard?.emit(key);
  };
  const toRound2 = () => {
    press('keydown-M', 2);
    press('keydown-E', 5);
    press('keydown-ENTER', 1);
  };
  const win = () => {
    toRound2();
    press('keydown-M', 4);
    press('keydown-E', 10);
    press('keydown-ENTER', 1);
  };

  const STATES: [string, () => void][] = [
    ['before the first input', () => undefined],
    [
      'with the pull winning',
      () => {
        press('keydown-M', 4);
        press('keydown-E', 3);
      },
    ],
    [
      'with the push winning',
      () => {
        press('keydown-M', 1);
        press('keydown-E', 9);
      },
    ],
    [
      'balanced in round 2, not yet mixed',
      () => {
        toRound2();
        press('keydown-M', 4);
        press('keydown-E', 10);
      },
    ],
    ['with the miss panel open', wrongMix],
    ['with the hint open', () => h.click(h.panelButton('Hint'))],
    ['after a win', win],
  ];

  it.each(STATES)('%s: on and off match a game started in that mode', (_name, play) => {
    const fresh = (hc: boolean) => {
      startIn(hc);
      play();
      const seen = look();
      h.restore();
      return seen;
    };
    const plain = fresh(true);
    const soft = fresh(false);
    expect(plain).not.toEqual(soft);
    for (const start of [false, true]) {
      startIn(start);
      play();
      const before = kept();
      for (const on of [!start, start]) {
        switchTo(on);
        expect(look(), `started ${start}, now ${on}`).toEqual(on ? plain : soft);
        expect(kept()).toEqual(before);
      }
      h.restore();
    }
  });

  it('restyles the hidden arrows too, so no picture keeps the old look', () => {
    startIn(false);
    press('keydown-M', 4);
    press('keydown-E', 3); // the pull wins: matter-blue arrows
    press('keydown-M', 2);
    press('keydown-E', 12); // 6 : 15 is balanced: the arrows hide
    switchTo(true);
    const arrows = [...textures].filter(([key]) => key.includes('ratio-arrow-'));
    expect(arrows).toHaveLength(6);
    for (const [, paint] of arrows) expect(paint).toContain(`["fillStyle",[${0xffffff},1]]`);
  });

  it('switches in the middle of the lean without touching the tween', () => {
    startIn(false, false);
    press('keydown-M', 1);
    const tweens = h.tweens.length;
    const killed = h.killedTweenTargets.length;
    const lean = h.scene['shown'].lean;
    h.scene['draw'](); // the tween's last frame before the Menu paused it
    const at = live().map((i) => [i.x, i.y, i.scale, i.visible]);
    switchTo(true);
    expect(h.tweens).toHaveLength(tweens);
    expect(h.killedTweenTargets).toHaveLength(killed);
    expect(h.scene['shown'].lean).toBe(lean);
    expect(live().map((i) => [i.x, i.y, i.scale, i.visible])).toEqual(at);
    expect(textures.get([...textures.keys()].find((k) => k.endsWith('ratio-ring'))!)).toContain(
      `["lineStyle",[4,${0xffffff},1]]`,
    );
  });

  it('removes its pictures on shutdown, and again after two restarts', () => {
    startIn(false);
    // The scientist, two trays, the universe, its ring, the balance mark and six arrows.
    const PICTURES = 12;
    for (let run = 0; run < 3; run++) {
      if (run > 0) h.create();
      expect(live()).toHaveLength(PICTURES);
      expect(textures.size).toBe(PICTURES);
      h.shutdown();
      expect(live()).toHaveLength(0);
      expect(textures.size).toBe(0);
    }
    expect(images).toHaveLength(3 * PICTURES);
  });

  it('after a win, many switches add nothing, and shutdown removes everything', () => {
    startIn(false);
    win();
    const counts = () => ({
      pictures: images.length,
      live: live().length,
      textures: textures.size,
      nodes: h.liveDomNodes(),
      window: h.windowListeners(),
      scene: h.sceneListeners(),
      keys: (h.scene.input.keyboard as unknown as { listenerCount(): number }).listenerCount(),
      tweens: h.tweens.length,
      timers: h.timers.length,
    });
    const before = counts();
    for (let i = 0; i < 5; i++) {
      switchTo(true);
      switchTo(false);
      expect(counts()).toEqual(before);
    }
    h.shutdown();
    expect(live()).toHaveLength(0);
    expect(textures.size).toBe(0);
    expect(h.liveDomNodes()).toBe(0);
    // A late call finds nothing to paint.
    switchTo(true);
    expect(textures.size).toBe(0);
    expect(images).toHaveLength(before.pictures);
  });
});
