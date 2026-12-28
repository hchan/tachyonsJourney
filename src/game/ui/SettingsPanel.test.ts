import { describe, expect, it, vi } from 'vitest';
import type { Settings } from '../../story/types';
import { HIT_CSS } from '../../core/uiScale';
import { openSettingsPanel } from './SettingsPanel';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  isConnected = true;
  name = '';
  value = '';
  min = '';
  max = '';
  step = '';
  checked = false;
  disabled = false;
  hidden = false;
  own = '';
  scrollIntoView?: (options: unknown) => void;
  constructor(
    public tag: string,
    public doc: FakeDoc,
  ) {}
  get textContent(): string {
    return this.own + this.kids.map((k) => k.textContent).join('');
  }
  set textContent(v: string) {
    this.own = v;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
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
    for (const f of [...(this.listeners.get(t) ?? [])]) f({ preventDefault() {}, ...e });
  }
  focus(): void {
    this.doc.activeElement = this;
  }
  contains(n: FakeEl): boolean {
    return this.all().includes(n);
  }
  all(): FakeEl[] {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
  count(): number {
    return [...this.listeners.values()].reduce((n, s) => n + s.size, 0);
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

const base: Settings = { reducedMotion: false, textSize: 'normal', soundOn: true, musicOn: true, effectsOn: true, volume: 0.8, highContrast: false, plainFont: false };

function setup(over: { settings?: Settings; os?: boolean } = {}) {
  const doc = new FakeDoc();
  const host = doc.createElement('div');
  const opener = doc.createElement('button');
  opener.focus();
  const onChange = vi.fn();
  const onClose = vi.fn();
  const h = openSettingsPanel(doc as unknown as Document, host as unknown as HTMLElement, {
    settings: over.settings ?? base,
    osPrefersReduced: over.os ?? false,
    onChange,
    onClose,
  });
  const root = h.root as unknown as FakeEl;
  /** The input inside the label whose visible text starts with `name`. */
  const byLabel = (name: string): FakeEl => {
    const label = root
      .all()
      .find((e) => e.tag === 'label' && e.kids.some((k) => k.tag === 'span' && k.own === name));
    const el = label?.kids.find((k) => k.tag === 'input');
    if (!el) throw new Error(`no labelled input ${name}`);
    return el;
  };
  return { doc, host, opener, onChange, onClose, h, root, byLabel };
}

describe('openSettingsPanel', () => {
  it('takes its overlay and key handler back when opening throws, without calling onClose (T-2099)', () => {
    const doc = new FakeDoc();
    const host = doc.createElement('div');
    const onClose = vi.fn();
    const error = new Error('open failed');
    let atThrow: number[] = [];
    const focus = vi.spyOn(FakeEl.prototype, 'focus').mockImplementation(() => {
      atThrow = [host.kids.length, doc.count()];
      throw error;
    });
    expect(() =>
      openSettingsPanel(doc as unknown as Document, host as unknown as HTMLElement, {
        settings: base,
        osPrefersReduced: false,
        onChange: vi.fn(),
        onClose,
      }),
    ).toThrow(error);
    focus.mockRestore();
    expect(atThrow).toEqual([1, 1]); // the overlay and the key handler were in place
    expect(host.kids).toHaveLength(0);
    expect(doc.count()).toBe(0);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('does not refocus an opener that is no longer connected', () => {
    const { opener, h } = setup();
    opener.isConnected = false;
    const spy = vi.spyOn(opener, 'focus');
    expect(() => h.close()).not.toThrow();
    expect(spy).not.toHaveBeenCalled();
  });

  it('leaves focus alone on close when it moved to an outside element', () => {
    const { doc, opener, h } = setup();
    const other = doc.createElement('button');
    other.focus();
    const spy = vi.spyOn(opener, 'focus');
    h.close();
    expect(spy).not.toHaveBeenCalled();
    expect(doc.activeElement).toBe(other);
  });

  it('keeps the percentage out of the slider label name', () => {
    const { byLabel } = setup();
    const label = byLabel('Volume').parent as FakeEl;
    const name = label.kids
      .filter((k) => k.tag === 'span' && k.attrs['aria-hidden'] !== 'true')
      .map((k) => k.textContent)
      .join('');
    expect(name).toBe('Volume');
    expect(label.textContent).toContain('80%');
  });

  it('is a labelled modal dialog with a visible heading and focuses the first control', () => {
    const { root, host, doc, byLabel } = setup();
    expect(root.attrs.role).toBe('dialog');
    expect(root.attrs['aria-modal']).toBe('true');
    const h2 = root.all().find((e) => e.tag === 'h2');
    expect(h2?.textContent).toBe('Settings');
    expect(root.attrs['aria-labelledby']).toBe(h2?.attrs.id);
    expect(host.kids).toContain(root);
    expect(doc.activeElement).toBe(byLabel('Less motion'));
  });

  it('gives every input an accessible label', () => {
    const { root } = setup();
    const inputs = root.all().filter((e) => e.tag === 'input');
    expect(inputs).toHaveLength(11);
    for (const i of inputs) {
      expect(i.parent?.tag).toBe('label');
      expect(i.parent?.textContent.length).toBeGreaterThan(0);
    }
  });

  it('emits one-field patches', () => {
    const { byLabel, onChange } = setup();
    const less = byLabel('Less motion');
    less.checked = true;
    less.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ reducedMotion: true });
    const music = byLabel('Music');
    music.checked = false;
    music.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ musicOn: false });
    const hc = byLabel('High contrast');
    hc.checked = true;
    hc.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ highContrast: true });
    const pf = byLabel('Plain font (easier to read)');
    pf.checked = true;
    pf.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ plainFont: true });
    const huge = byLabel('Huge');
    huge.checked = true;
    huge.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ textSize: 'huge' });
    const max = byLabel('Biggest (200 %)');
    max.checked = true;
    max.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ textSize: 'max' });
    expect(onChange).toHaveBeenCalledTimes(6);
  });

  it('shows the OS note and a checked, disabled box when the device asks for less motion', () => {
    const calm = setup({ os: true });
    const box = calm.byLabel('Less motion');
    expect(box.checked).toBe(true);
    expect(box.disabled).toBe(true);
    const note = calm.root.all().find((e) => e.own === 'Your device asks for less motion, so this is on and locked.');
    expect(note?.hidden).toBe(false);
    expect(note?.attrs.id).toBe('settings-less-motion-note');
    expect(box.attrs['aria-describedby']).toBe(note?.attrs.id);
    const plain = setup();
    expect(plain.byLabel('Less motion').disabled).toBe(false);
    const hidden = plain.root.all().find((e) => e.own === 'Your device asks for less motion, so this is on and locked.');
    expect(hidden?.hidden).toBe(true);
    expect(plain.byLabel('Less motion').attrs['aria-describedby']).toBeUndefined();
  });

  it('Sound, Sound effects and Volume emit their own patches', () => {
    const { byLabel, onChange } = setup();
    const snd = byLabel('Sound');
    snd.checked = false;
    snd.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ soundOn: false });
    const fx = byLabel('Sound effects');
    fx.checked = false;
    fx.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ effectsOn: false });
    const vol = byLabel('Volume');
    vol.value = '35';
    vol.dispatch('input');
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.35 }, { persist: false });
  });

  it('a drag previews on every input and persists once on change', () => {
    const { byLabel, onChange } = setup();
    const vol = byLabel('Volume');
    for (const v of ['10', '15', '20', '25']) {
      vol.value = v;
      vol.dispatch('input');
    }
    expect(onChange).toHaveBeenCalledTimes(4);
    expect(onChange.mock.calls.every((c) => c[1]?.persist === false)).toBe(true);
    vol.dispatch('change');
    expect(onChange).toHaveBeenCalledTimes(5);
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.25 });
    vol.dispatch('change');
    expect(onChange).toHaveBeenCalledTimes(5);
  });

  it('closing mid-drag persists the last value once', () => {
    const { byLabel, onChange, h } = setup();
    const vol = byLabel('Volume');
    vol.value = '40';
    vol.dispatch('input');
    h.close();
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.4 });
  });

  it('the slider is 0-100 by 5, shows a percentage and steps with the arrow keys', () => {
    const { byLabel, onChange, root } = setup();
    const vol = byLabel('Volume');
    expect([vol.type, vol.min, vol.max, vol.step]).toEqual(['range', '0', '100', '5']);
    expect(vol.value).toBe('80');
    expect(vol.attrs['aria-valuetext']).toBe('80 percent');
    expect(root.textContent).toContain('80%');
    vol.dispatch('keydown', { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.75 });
    expect(vol.value).toBe('75');
    vol.dispatch('keydown', { key: 'ArrowUp' });
    vol.dispatch('keydown', { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.85 });
    expect(root.textContent).toContain('85%');
    for (let i = 0; i < 10; i++) vol.dispatch('keydown', { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith({ volume: 1 });
    vol.dispatch('keydown', { key: 'a' });
    expect(onChange).toHaveBeenCalledTimes(13);
  });

  it('Sound off disables Music, Sound effects and Volume but keeps their values', () => {
    const { h, byLabel } = setup();
    h.update({ ...base, soundOn: false, musicOn: false, volume: 0.4 });
    for (const n of ['Music', 'Sound effects', 'Volume']) expect(byLabel(n).disabled).toBe(true);
    expect(byLabel('Sound').disabled).toBe(false);
    expect(byLabel('Music').checked).toBe(false);
    expect(byLabel('Sound effects').checked).toBe(true);
    expect(byLabel('Volume').value).toBe('40');
    h.update({ ...base });
    for (const n of ['Music', 'Sound effects', 'Volume']) expect(byLabel(n).disabled).toBe(false);
  });

  it('Escape closes and restores focus', () => {
    const { doc, opener, onClose, host, root } = setup();
    doc.dispatch('keydown', { key: 'Escape' });
    expect(onClose).toHaveBeenCalledOnce();
    expect(host.kids).not.toContain(root);
    expect(doc.activeElement).toBe(opener);
  });

  it('Done closes; close() twice calls onClose once; no listeners remain', () => {
    const { root, byLabel, onChange, onClose, h, doc } = setup();
    const inputs = root.all().filter((e) => e.tag === 'input');
    const done = root.all().find((e) => e.tag === 'button') as FakeEl;
    done.dispatch('click');
    h.close();
    expect(onClose).toHaveBeenCalledOnce();
    const music = byLabel('Music');
    music.checked = false;
    music.dispatch('change');
    expect(onChange).not.toHaveBeenCalled();
    expect(inputs.every((i) => i.count() === 0)).toBe(true);
    expect(done.count()).toBe(0);
    expect(doc.count()).toBe(0);
  });

  it('traps Tab and Shift+Tab inside the dialog', () => {
    const { root, doc, byLabel } = setup();
    const done = root.all().find((e) => e.tag === 'button') as FakeEl;
    done.focus();
    const prevent = vi.fn();
    doc.dispatch('keydown', { key: 'Tab', preventDefault: prevent });
    expect(doc.activeElement).toBe(byLabel('Less motion'));
    expect(prevent).toHaveBeenCalled();
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(doc.activeElement).toBe(done);
  });

  it('Shift+Tab wraps to Done without scrolling the list', () => {
    const { root, doc } = setup();
    const done = root.all().find((e) => e.tag === 'button') as FakeEl;
    const focus = vi.spyOn(done, 'focus');
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true });
    expect(focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it('starts on the checked text-size radio when the locked Less motion box is disabled', () => {
    const { doc, byLabel } = setup({ os: true, settings: { ...base, textSize: 'large' } });
    expect(byLabel('Less motion').disabled).toBe(true);
    expect(doc.activeElement).toBe(byLabel('Large'));
  });

  it('Shift+Tab from the first enabled control wraps to Done when Less motion is locked', () => {
    const { doc, root, byLabel } = setup({ os: true });
    const done = root.all().find((e) => e.tag === 'button') as FakeEl;
    expect(doc.activeElement).toBe(byLabel('Normal'));
    const prevent = vi.fn();
    doc.dispatch('keydown', { key: 'Tab', shiftKey: true, preventDefault: prevent });
    expect(prevent).toHaveBeenCalled();
    expect(doc.activeElement).toBe(done);
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(byLabel('Normal'));
  });

  it('Tab skips disabled controls while Sound is off', () => {
    const { doc, h, byLabel } = setup();
    h.update({ ...base, soundOn: false });
    byLabel('Music').focus();
    const prevent = vi.fn();
    doc.dispatch('keydown', { key: 'Tab', preventDefault: prevent });
    expect(prevent).toHaveBeenCalled();
    expect(doc.activeElement).toBe(byLabel('Less motion'));
    const done = (h.root as unknown as FakeEl).all().find((e) => e.tag === 'button') as FakeEl;
    done.focus();
    doc.dispatch('keydown', { key: 'Tab' });
    expect(doc.activeElement).toBe(byLabel('Less motion'));
  });

  it('ArrowDown steps the volume down by 5 and never goes below 0', () => {
    const { byLabel, onChange } = setup({ settings: { ...base, volume: 0.1 } });
    const vol = byLabel('Volume');
    vol.dispatch('keydown', { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.05 });
    vol.dispatch('keydown', { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0 });
    vol.dispatch('keydown', { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0 });
    expect(vol.value).toBe('0');
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('update() reflects new values', () => {
    const { h, byLabel } = setup();
    h.update({ reducedMotion: true, textSize: 'large', soundOn: true, musicOn: false, effectsOn: true, volume: 0.8, highContrast: true, plainFont: true });
    expect(byLabel('Less motion').checked).toBe(true);
    expect(byLabel('Large').checked).toBe(true);
    expect(byLabel('Normal').checked).toBe(false);
    expect(byLabel('Music').checked).toBe(false);
    expect(byLabel('High contrast').checked).toBe(true);
    expect(byLabel('Plain font (easier to read)').checked).toBe(true);
    const root = h.root as unknown as FakeEl;
    expect(root.textContent).toMatch(/Music.*Off/);
  });

  it('every control and button has a hit area of at least 44 px', () => {
    const { root } = setup();
    const controls = root.all().filter((e) => e.tag === 'input' || e.tag === 'button');
    expect(controls.length).toBe(12);
    for (const c of controls) {
      expect(c.style.minHeight ?? c.style.height).toBe(HIT_CSS);
      if (c.type !== 'range') expect(c.style.minWidth ?? c.style.width).toBe(HIT_CSS);
    }
    for (const l of root.all().filter((e) => e.tag === 'label')) expect(l.style.minHeight).toBe(HIT_CSS);
  });

  it('scrolls when short and keeps the Done row sticky at the bottom', () => {
    const { root } = setup();
    expect(root.style.overflowY).toBe('auto');
    expect(root.style.maxHeight ?? '').toBe('');
    const done = root.all().find((e) => e.tag === 'button') as FakeEl;
    const bar = done.parent as FakeEl;
    expect(bar).not.toBe(root);
    expect(bar.parent).toBe(root);
    expect(bar.style.position).toBe('sticky');
    expect(bar.style.bottom).toBe('0');
    expect(bar.style.background).not.toBe('');
    expect(root.kids[root.kids.length - 1]).toBe(bar);
  });

  it('shows nothing under or beside the Done row: the row, not the panel, holds the edge padding', () => {
    const { root } = setup();
    const bar = (root.all().find((e) => e.tag === 'button') as FakeEl).parent as FakeEl;
    // A sticky row stops at the panel's padding, and options scroll on through that strip.
    expect(root.style.padding).toBe('1rem 1rem 0');
    expect(bar.style.margin).toBe('0 -1rem');
    expect(bar.style.padding).toBe('0.5rem 1rem 1rem');
  });

  it('brings the chosen text-size radio back into view once the new size is applied', () => {
    const { doc, byLabel, onChange } = setup();
    const huge = byLabel('Huge');
    const log: unknown[] = [];
    // The caller resizes the panel inside onChange; the scroll has to come after that.
    onChange.mockImplementation(() => log.push('size applied'));
    huge.scrollIntoView = (options) => log.push(options);
    huge.focus();
    huge.checked = true;
    huge.dispatch('change');
    // 'nearest' leaves a radio that is still in view where it is, so a mouse click makes no jump.
    expect(log).toEqual(['size applied', { block: 'nearest' }]);
    expect(doc.activeElement).toBe(huge);
  });

  it('scrolls a focused control and its focus ring clear of the Done row', () => {
    const { root } = setup();
    // Below: the row (0.5rem + button + 1rem) and the 5px ring. Above: the ring. 1px each for rounding.
    expect(root.style.scrollPadding).toBe(`6px 0 calc(1.5rem + ${HIT_CSS} + 6px)`);
  });
});
