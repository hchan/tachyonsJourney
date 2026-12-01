import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Settings } from '../../story/types';
import { openSettingsPanel, VOLUME_DRAG_DEBOUNCE_MS } from './SettingsPanel';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
type Fn = (e: unknown) => void;

class FakeEl {
  attrs: Record<string, string> = {};
  style: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  listeners = new Map<string, Set<Fn>>();
  type = '';
  name = '';
  value = '';
  min = '';
  max = '';
  step = '';
  checked = false;
  disabled = false;
  hidden = false;
  own = '';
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

const base: Settings = { reducedMotion: false, textSize: 'normal', soundOn: true, musicOn: true, effectsOn: true, volume: 0.8, highContrast: false };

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
  afterEach(() => vi.useRealTimers());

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

  it('a slider drag reports once after it pauses, and at once on release', () => {
    vi.useFakeTimers();
    const { byLabel, onChange, root } = setup();
    const vol = byLabel('Volume');
    for (const v of ['50', '55', '60']) {
      vol.value = v;
      vol.dispatch('input');
    }
    expect(onChange).not.toHaveBeenCalled();
    expect(root.textContent).toContain('60%');
    vi.advanceTimersByTime(VOLUME_DRAG_DEBOUNCE_MS);
    expect(onChange).toHaveBeenCalledOnce();
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.6 });
    vol.value = '70';
    vol.dispatch('input');
    vol.dispatch('change');
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.7 });
    vi.advanceTimersByTime(1000);
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('closing cancels a pending drag report', () => {
    vi.useFakeTimers();
    const { byLabel, onChange, h } = setup();
    const vol = byLabel('Volume');
    vol.value = '10';
    vol.dispatch('input');
    h.close();
    vi.advanceTimersByTime(1000);
    expect(onChange).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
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
    expect(inputs).toHaveLength(9);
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
    const huge = byLabel('Huge');
    huge.checked = true;
    huge.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ textSize: 'huge' });
    expect(onChange).toHaveBeenCalledTimes(4);
  });

  it('shows the OS note and a checked, disabled box when the device asks for less motion', () => {
    const calm = setup({ os: true });
    const box = calm.byLabel('Less motion');
    expect(box.checked).toBe(true);
    expect(box.disabled).toBe(true);
    const note = calm.root.all().find((e) => e.own === 'Your device already asks for less motion.');
    expect(note?.hidden).toBe(false);
    const plain = setup();
    expect(plain.byLabel('Less motion').disabled).toBe(false);
    const hidden = plain.root.all().find((e) => e.own === 'Your device already asks for less motion.');
    expect(hidden?.hidden).toBe(true);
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
    vol.dispatch('change');
    expect(onChange).toHaveBeenLastCalledWith({ volume: 0.35 });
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

  it('update() reflects new values', () => {
    const { h, byLabel } = setup();
    h.update({ reducedMotion: true, textSize: 'large', soundOn: true, musicOn: false, effectsOn: true, volume: 0.8, highContrast: true });
    expect(byLabel('Less motion').checked).toBe(true);
    expect(byLabel('Large').checked).toBe(true);
    expect(byLabel('Normal').checked).toBe(false);
    expect(byLabel('Music').checked).toBe(false);
    expect(byLabel('High contrast').checked).toBe(true);
    const root = h.root as unknown as FakeEl;
    expect(root.textContent).toMatch(/Music.*Off/);
  });
});
