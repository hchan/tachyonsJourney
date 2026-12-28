import { describe, expect, it, vi } from 'vitest';
import { HIT_CSS } from '../../core/uiScale';
import { toCalendar } from '../../core/cosmicCalendar';
import { COSMIC_EVENTS, COSMIC_FUTURE } from '../../story/cosmicCalendar';
import {
  COSMIC_PANEL_TEXT,
  formatAge,
  YEARS_PER_SECOND,
  openCosmicCalendarPanel,
  type CosmicPanelEntry,
} from './CosmicCalendarPanel';

type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  isConnected = true;
  own = '';
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get children(): FakeEl[] {
    return this.kids;
  }
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join(' ');
  }
  set textContent(v: string) {
    this.own = v;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  removeAttribute(k: string): void {
    delete this.attrs[k];
  }
  appendChild(c: FakeEl): FakeEl {
    c.parent = this;
    this.kids.push(c);
    return c;
  }
  remove(): void {
    if (!this.parent) return;
    this.parent.kids = this.parent.kids.filter((k) => k !== this);
    this.parent = null;
  }
  addEventListener(t: string, f: Fn): void {
    if (!this.listeners.has(t)) this.listeners.set(t, new Set());
    this.listeners.get(t)?.add(f);
  }
  removeEventListener(t: string, f: Fn): void {
    this.listeners.get(t)?.delete(f);
  }
  dispatch(t: string, e: object = {}): void {
    for (const f of [...(this.listeners.get(t) ?? [])])
      f({ preventDefault() {}, stopPropagation() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  count(): number {
    return this.all().reduce(
      (n, el) => n + [...el.listeners.values()].reduce((m, s) => m + s.size, 0),
      0,
    );
  }
}

class FakeDoc extends FakeEl {
  activeElement: FakeEl | null = null;
  constructor() {
    super('#document', null as unknown as FakeDoc);
    this.doc = this;
  }
  createElement(tag: string): FakeEl {
    return new FakeEl(tag, this);
  }
}

const entries: CosmicPanelEntry[] = COSMIC_EVENTS.map((e) => ({
  id: e.id,
  title: e.title,
  body: e.body,
  tag: e.tag,
  yearsAgo: e.yearsAgo,
  ...toCalendar(e.yearsAgo),
}));

function setup(withFuture = false) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onClose = vi.fn();
  const h = openCosmicCalendarPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    entries,
    future: withFuture ? COSMIC_FUTURE[0] : undefined,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  const buttons = () => root.all().filter((e) => e.tag === 'button');
  const find = (text: string) => buttons().find((b) => b.textContent.startsWith(text)) as FakeEl;
  return { doc, host, opener, onClose, h, root, buttons, find };
}

describe('formatAge', () => {
  it('words the real age honestly', () => {
    expect(formatAge(4.57e9)).toBe('about 4.6 billion years ago');
    expect(formatAge(540e6)).toBe('about 540 million years ago');
    expect(formatAge(300_000)).toBe('about 300,000 years ago');
    expect(formatAge(0)).toBe('right now');
  });
});

describe('openCosmicCalendarPanel', () => {
  it.each(['append', 'focus'] as const)(
    'takes its overlay and listeners back when the %s throws, without calling onClose (T-2104)',
    (step) => {
      const doc = new FakeDoc();
      const host = doc.createElement('div');
      const onClose = vi.fn();
      const error = new Error('open failed');
      let overlay: FakeEl | undefined;
      let atThrow: number[] = [];
      const fail = (): never => {
        overlay = host.kids[0];
        atThrow = [host.kids.length, doc.count()];
        throw error;
      };
      const spy =
        step === 'append'
          ? vi.spyOn(host, 'appendChild').mockImplementation((c) => {
              // Attach first, so the test also proves a half-done append is taken back.
              c.parent = host;
              host.kids.push(c);
              return fail();
            })
          : vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(fail);
      let caught: unknown;
      try {
        openCosmicCalendarPanel(doc as unknown as Document, host as unknown as HTMLElement, { entries, onClose });
      } catch (e) {
        caught = e;
      } finally {
        spy.mockRestore();
      }
      expect(caught).toBe(error);
      expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
      expect(host.kids).toHaveLength(0);
      expect(doc.count()).toBe(0);
      expect(overlay?.all().every((e) => e.count() === 0)).toBe(true);
      expect(onClose).not.toHaveBeenCalled();
    },
  );

  it('is a labelled dialog with a month list and one button per event', () => {
    const { root, host, buttons } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    const h2 = root.all().find((e) => e.tag === 'h2');
    expect(root.attrs['aria-labelledby']).toBe(h2?.attrs.id);
    expect(host.kids).toContain(root);
    expect(root.all().filter((e) => e.tag === 'h3')).toHaveLength(12);
    // zoom + back (hidden) + every event + close
    expect(buttons()).toHaveLength(entries.length + 3);
    expect(buttons().filter((b) => 'hidden' in b.attrs)).toHaveLength(1);
  });

  it('opens a detail card with date, real age and the tag in words', () => {
    const { root, doc, find } = setup();
    const b = find('The Sun forms');
    b.dispatch('click');
    const card = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
    expect(card.attrs['aria-label']).toBe('The Sun forms');
    expect(card.textContent).toContain('On the calendar: 2 September');
    expect(card.textContent).toContain('Real age: about 4.6 billion years ago');
    expect(card.textContent).toContain('Established');
    expect(doc.activeElement).toBe(card);
    expect(b.attrs['aria-expanded']).toBe('true');
  });

  it('resets the old event aria-expanded and keeps one card when another opens', () => {
    const { root, find } = setup();
    const sun = find('The Sun forms');
    const moon = find('The Moon forms');
    sun.dispatch('click');
    moon.dispatch('click');
    expect(sun.attrs['aria-expanded']).toBe('false');
    expect(moon.attrs['aria-expanded']).toBe('true');
    expect(root.all().filter((e) => e.attrs.role === 'region')).toHaveLength(1);
  });

  it('lists the 1998 discovery and opens its card (T-1974)', () => {
    const { root, find } = setup();
    find('Scientists spot the speed-up').dispatch('click');
    const card = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
    expect(card.textContent).toContain('On the calendar: 31 December');
    expect(card.textContent).toContain('In 1998');
    expect(card.textContent).toContain('Established');
  });

  it('shows the matching tag word for a best-idea event', () => {
    const { root, find } = setup();
    find('The Moon forms').dispatch('click');
    const card = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
    expect(card.textContent).toContain('Best idea');
  });

  it('zooms into 31 December hour by hour and back', () => {
    const { root, buttons, find } = setup();
    const zoom = find(COSMIC_PANEL_TEXT.zoomOn);
    zoom.dispatch('click');
    expect(zoom.textContent).toBe(COSMIC_PANEL_TEXT.zoomMinute);
    const back = find(COSMIC_PANEL_TEXT.backToYear);
    expect('hidden' in back.attrs).toBe(false);
    const hours = root.all().filter((e) => e.tag === 'h3');
    expect(hours).toHaveLength(24);
    expect(hours[0]?.textContent).toBe('00:00');
    // Only the 31 December events remain: Our species, First farms, Written history, Galaxies are
    // rushing apart, Scientists spot the speed-up, Today.
    expect(buttons().filter((b) => b.attrs.hidden === undefined)).toHaveLength(6 + 3);
    find('Our species').dispatch('click');
    const card = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
    expect(card.textContent).toContain('31 December, 23:');
    back.dispatch('click');
    expect(root.all().filter((e) => e.tag === 'h3')).toHaveLength(12);
    expect(root.all().some((e) => e.attrs.role === 'region')).toBe(false);
  });

  it('zooms into the last minute, second by second, and keeps focus inside', () => {
    const { root, doc, buttons, find } = setup();
    const zoom = find(COSMIC_PANEL_TEXT.zoomOn);
    zoom.dispatch('click');
    zoom.dispatch('click');
    const rows = root.all().filter((e) => e.tag === 'h3');
    expect(rows).toHaveLength(6);
    expect(rows[0]?.textContent).toBe('23:59:00 to 23:59:09');
    expect(root.textContent).toContain(COSMIC_PANEL_TEXT.minuteIntro(YEARS_PER_SECOND));
    expect(YEARS_PER_SECOND).toBe(440);
    expect(root.textContent).toContain('about 440 years');
    const titles = buttons().map((b) => b.textContent);
    expect(titles.some((t) => t.startsWith('Written history') && t.includes('23:59:49'))).toBe(
      true,
    );
    expect(titles.some((t) => t.startsWith('Today') && t.includes('23:59:59'))).toBe(true);
    expect(titles.some((t) => t.startsWith('Our species'))).toBe(false);
    // The zoom button is hidden at the deepest level; focus moved to Back, inside the dialog.
    expect('hidden' in zoom.attrs).toBe(true);
    const back = find(COSMIC_PANEL_TEXT.backToDay);
    expect(doc.activeElement).toBe(back);
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(root.all()).toContain(doc.activeElement as FakeEl);
    back.dispatch('click');
    expect(root.all().filter((e) => e.tag === 'h3')).toHaveLength(24);
    expect(root.all()).toContain(doc.activeElement as FakeEl);
    expect(doc.activeElement).toBe(zoom);
  });

  it('gives each panel its own title id', () => {
    const a = setup();
    const b = setup();
    const ida = a.root.all().find((e) => e.tag === 'h2')?.attrs.id;
    const idb = b.root.all().find((e) => e.tag === 'h2')?.attrs.id;
    expect(ida).toBeTruthy();
    expect(ida).not.toBe(idb);
    expect(a.root.attrs['aria-labelledby']).toBe(ida);
  });

  it('has no aria-live region and puts the open card after its button in the Tab ring', () => {
    const { root, doc, find, buttons } = setup();
    expect(root.all().some((e) => 'aria-live' in e.attrs)).toBe(false);
    const b = find('Today');
    b.dispatch('click');
    const card = root.all().find((e) => e.attrs.role === 'region') as FakeEl;
    b.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(card);
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(buttons()[buttons().length - 1]);
  });

  it('does not refocus an opener that left the page', () => {
    const { doc, opener, h } = setup();
    opener.isConnected = false;
    const focus = vi.spyOn(opener, 'focus');
    h.close();
    expect(focus).not.toHaveBeenCalled();
    expect(doc.activeElement).not.toBe(opener);
  });

  it('cycles Tab through the controls in page order and stops propagation', () => {
    const { doc, buttons } = setup();
    const ring = buttons().filter((b) => !('hidden' in b.attrs));
    ring[0]?.focus();
    const stop = vi.fn();
    doc.dispatch('keydown', { key: 'Tab', stopPropagation: stop });
    expect(stop).toHaveBeenCalledOnce();
    expect(doc.activeElement).toBe(ring[1]);
    ring[ring.length - 1]?.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(ring[0]);
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(ring[ring.length - 1]);
  });

  it('closes on Escape, removes every listener and node, restores focus, reports once', () => {
    const { doc, host, opener, onClose, root, find, h } = setup();
    find('Today').dispatch('click');
    expect(doc.count() + root.count()).toBeGreaterThan(0);
    doc.dispatch('keydown', { key: 'Escape' });
    expect(host.kids).not.toContain(root);
    expect(doc.listeners.get('keydown')?.size ?? 0).toBe(0);
    expect(root.count()).toBe(0);
    expect(doc.activeElement).toBe(opener);
    doc.dispatch('keydown', { key: 'Escape' });
    h.close();
    h.close();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes with the Close button and sizes every button with HIT_CSS', () => {
    const { host, onClose, buttons, find } = setup();
    for (const b of buttons()) expect(b.style.minHeight).toBe(HIT_CSS);
    find(COSMIC_PANEL_TEXT.close).dispatch('click');
    expect(host.kids).toHaveLength(0);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('leaves a gap under each event button at every zoom level (T-1980)', () => {
    const { root, find } = setup();
    // Buttons sit one to a list item, so the item's margin is the space between neighbours.
    const items = () => root.all().filter((e) => e.tag === 'li' && e.kids[0]?.tag === 'button');
    const check = (count: number) => {
      expect(items()).toHaveLength(count);
      for (const li of items()) {
        expect(li.style.marginBottom).toBe('0.5rem');
        expect(li.kids[0]?.style.minHeight).toBe(HIT_CSS);
      }
    };
    check(entries.length);
    find(COSMIC_PANEL_TEXT.zoomOn).dispatch('click');
    check(6);
    find(COSMIC_PANEL_TEXT.zoomMinute).dispatch('click');
    check(
      entries.filter((e) => e.month === 12 && e.day === 31 && e.hh === 23 && e.mm === 59).length,
    );
  });

  it('uses no motion: no transition or animation styles anywhere', () => {
    const { root } = setup();
    for (const e of root.all()) {
      expect(Object.keys(e.style).some((k) => /transition|animation/i.test(k))).toBe(false);
    }
  });
});

describe('future card', () => {
  it('shows after Today at the year level only, marked as a best idea about the future', () => {
    const { root, buttons, find } = setup(true);
    const texts = () => buttons().map((b) => b.textContent);
    const all = texts();
    const today = all.findIndex((t) => t.startsWith('Today'));
    const next = all.findIndex((t) => t.startsWith('Next year?'));
    expect(today).toBeGreaterThan(-1);
    expect(next).toBeGreaterThan(today);
    expect(all.length - 1).toBeGreaterThan(next); // only Close follows
    expect(root.textContent).toContain(COSMIC_PANEL_TEXT.futureMark);
    find('Next year?').dispatch('click');
    expect(root.textContent).toContain(COSMIC_FUTURE[0]!.body);
    expect(root.textContent).toContain('best idea');
    // zoom in: gone
    find(COSMIC_PANEL_TEXT.zoomOn).dispatch('click');
    expect(texts().some((t) => t.startsWith('Next year?'))).toBe(false);
    expect(root.textContent).not.toContain(COSMIC_PANEL_TEXT.futureMark);
    find(COSMIC_PANEL_TEXT.zoomMinute).dispatch('click');
    expect(texts().some((t) => t.startsWith('Next year?'))).toBe(false);
  });

  it('is absent when no future card is given', () => {
    const { buttons } = setup(false);
    expect(buttons().some((b) => b.textContent.startsWith('Next year?'))).toBe(false);
  });
});
