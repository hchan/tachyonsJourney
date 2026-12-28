import { HIT_CSS } from '../../core/uiScale';
import type { Settings, TextSize } from '../../story/types';

/** Accessible settings dialog. DOM only: takes values, reports one-field patches. */

export const SETTINGS_TEXT = {
  title: 'Settings',
  lessMotion: 'Less motion',
  osReduced: 'Your device asks for less motion, so this is on and locked.',
  textSize: 'Text size',
  sound: 'Sound',
  music: 'Music',
  effects: 'Sound effects',
  volume: 'Volume',
  highContrast: 'High contrast',
  plainFont: 'Plain font (easier to read)',
  done: 'Done',
  on: 'On',
  off: 'Off',
} as const;

export const TEXT_SIZE_LABELS: Readonly<Record<TextSize, string>> = {
  normal: 'Normal',
  large: 'Large',
  huge: 'Huge',
  max: 'Biggest (200 %)',
};

const TEXT_SIZES: readonly TextSize[] = ['normal', 'large', 'huge', 'max'];
const HIT = HIT_CSS; // at least 44px, scales with text size and --ui-scale.
const VOLUME_STEP = 5;

export interface SettingsPanelOptions {
  settings: Settings;
  osPrefersReduced: boolean;
  /** `{ persist: false }` marks a live preview (slider drag); the final value arrives without it. */
  onChange(patch: Partial<Settings>, options?: { persist?: boolean }): void;
  onClose(): void;
}

export interface SettingsPanelHandle {
  root: HTMLElement;
  close(): void;
  update(s: Settings): void;
}

type Focusable = HTMLElement & { focus(): void };

export function openSettingsPanel(
  doc: Document,
  host: HTMLElement,
  opts: SettingsPanelOptions,
): SettingsPanelHandle {
  const previous = doc.activeElement as Focusable | null;
  let closed = false;
  const cleanups: Array<() => void> = [];

  const listen = (
    target: { addEventListener: (t: string, f: never) => void; removeEventListener: (t: string, f: never) => void },
    type: string,
    fn: (e: never) => void,
  ): void => {
    target.addEventListener(type, fn as never);
    cleanups.push(() => target.removeEventListener(type, fn as never));
  };

  const root = doc.createElement('div');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-labelledby', 'settings-title');
  // No bottom padding here: a sticky row stops at it, and options would show underneath. The Done row has it.
  root.style.padding = '1rem 1rem 0';
  // Focus scrolls a control clear of the Done row (0.5rem + button + 1rem) and keeps its focus ring in view:
  // 5px of ring, 1px for rounding.
  root.style.scrollPadding = `6px 0 calc(1.5rem + ${HIT} + 6px)`;
  root.style.background = '#1b2540'; // opaque, so the sticky Done row hides what scrolls under it
  root.style.color = '#e8eefc';
  // A 390x219 frame cannot hold every row: scroll inside the dialog.
  root.style.overflowY = 'auto';

  const title = doc.createElement('h2');
  title.setAttribute('id', 'settings-title');
  title.textContent = SETTINGS_TEXT.title;
  root.appendChild(title);

  const row = (): HTMLElement => {
    const r = doc.createElement('label');
    r.style.display = 'flex';
    r.style.alignItems = 'center';
    r.style.gap = '0.5rem';
    r.style.minHeight = HIT;
    r.style.minWidth = HIT;
    return r;
  };
  const input = (type: 'checkbox' | 'radio'): HTMLInputElement => {
    const i = doc.createElement('input');
    i.type = type;
    i.style.width = HIT;
    i.style.height = HIT;
    i.style.minWidth = HIT;
    i.style.minHeight = HIT;
    i.style.margin = '0';
    return i;
  };
  const text = (label: HTMLElement, t: string): HTMLElement => {
    const s = doc.createElement('span');
    s.textContent = t;
    label.appendChild(s);
    return s;
  };

  // Checkbox whose visible word says On/Off, so state is never colour-only.
  const checkbox = (
    name: string,
    onToggle: (v: boolean) => void,
  ): { box: HTMLInputElement; state: HTMLElement } => {
    const label = row();
    const box = input('checkbox');
    label.appendChild(box);
    text(label, name);
    const state = text(label, '');
    root.appendChild(label);
    listen(box, 'change', () => onToggle(box.checked));
    return { box, state };
  };

  const less = checkbox(SETTINGS_TEXT.lessMotion, (v) => opts.onChange({ reducedMotion: v }));
  const note = doc.createElement('p');
  note.textContent = SETTINGS_TEXT.osReduced;
  note.setAttribute('id', 'settings-less-motion-note');
  note.hidden = !opts.osPrefersReduced;
  if (opts.osPrefersReduced) less.box.setAttribute('aria-describedby', 'settings-less-motion-note');
  root.appendChild(note);

  const group = doc.createElement('fieldset');
  group.setAttribute('role', 'radiogroup');
  const legend = doc.createElement('legend');
  legend.textContent = SETTINGS_TEXT.textSize;
  group.appendChild(legend);
  const radios = new Map<TextSize, HTMLInputElement>();
  for (const size of TEXT_SIZES) {
    const label = row();
    const radio = input('radio');
    radio.name = 'settings-text-size';
    radio.value = size;
    label.appendChild(radio);
    text(label, TEXT_SIZE_LABELS[size]);
    group.appendChild(label);
    radios.set(size, radio);
    listen(radio, 'change', () => {
      if (!radio.checked) return;
      opts.onChange({ textSize: size });
      // The browser scrolled to this radio at the old size; onChange has just resized the panel. 'nearest'
      // keeps to the scroll padding and leaves a radio that is still in view where it is.
      radio.scrollIntoView?.({ block: 'nearest' });
    });
  }
  root.appendChild(group);

  const sound = checkbox(SETTINGS_TEXT.sound, (v) => opts.onChange({ soundOn: v }));
  const music = checkbox(SETTINGS_TEXT.music, (v) => opts.onChange({ musicOn: v }));
  const effects = checkbox(SETTINGS_TEXT.effects, (v) => opts.onChange({ effectsOn: v }));

  // Volume slider, 0-100 in steps of 5, with a visible percentage.
  const volumeRow = row();
  text(volumeRow, SETTINGS_TEXT.volume);
  const slider = doc.createElement('input');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '100';
  slider.step = String(VOLUME_STEP);
  slider.style.minHeight = HIT;
  slider.style.flex = '1 1 6rem';
  slider.style.minWidth = '6rem';
  volumeRow.appendChild(slider);
  const percent = text(volumeRow, '');
  percent.style.minWidth = '3.5ch';
  // The slider's aria-valuetext already says the value; keep it out of the label's name.
  percent.setAttribute('aria-hidden', 'true');
  root.appendChild(volumeRow);
  const sliderPercent = (): number => {
    const n = Number(slider.value);
    return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 0;
  };
  const showPercent = (pct: number): void => {
    slider.value = String(pct);
    percent.textContent = `${pct}%`;
    slider.setAttribute('aria-valuetext', `${pct} percent`);
  };
  // A drag previews live on every `input`; it is saved once on `change` (release) or on close.
  let unsavedVolume = false;
  const saveVolume = (): void => {
    if (!unsavedVolume) return;
    unsavedVolume = false;
    opts.onChange({ volume: sliderPercent() / 100 });
  };
  listen(slider, 'input', () => {
    const pct = sliderPercent();
    showPercent(pct);
    unsavedVolume = true;
    opts.onChange({ volume: pct / 100 }, { persist: false });
  });
  listen(slider, 'change', saveVolume);
  // Arrows step by 5 even where the browser would do something finer.
  listen(slider, 'keydown', (e: KeyboardEvent) => {
    const delta =
      e.key === 'ArrowRight' || e.key === 'ArrowUp' ? VOLUME_STEP
      : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -VOLUME_STEP
      : 0;
    if (delta === 0) return;
    e.preventDefault();
    const pct = Math.min(100, Math.max(0, sliderPercent() + delta));
    showPercent(pct);
    unsavedVolume = false;
    opts.onChange({ volume: pct / 100 });
  });

  const contrast = checkbox(SETTINGS_TEXT.highContrast, (v) => opts.onChange({ highContrast: v }));
  const plain = checkbox(SETTINGS_TEXT.plainFont, (v) => opts.onChange({ plainFont: v }));

  const done = doc.createElement('button');
  done.type = 'button';
  done.textContent = SETTINGS_TEXT.done;
  done.style.minHeight = HIT;
  done.style.minWidth = HIT;
  // Sticky footer: Done stays visible while the rest of the panel scrolls.
  const bar = doc.createElement('div');
  bar.style.position = 'sticky';
  bar.style.bottom = '0';
  bar.style.background = 'inherit';
  // Edge to edge, so a focus ring or control scrolling past cannot peek out beside it either.
  bar.style.margin = '0 -1rem';
  bar.style.padding = '0.5rem 1rem 1rem';
  bar.appendChild(done);
  root.appendChild(bar);

  const update = (s: Settings): void => {
    const forced = opts.osPrefersReduced;
    less.box.checked = forced || s.reducedMotion;
    less.box.disabled = forced;
    less.state.textContent = less.box.checked ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    sound.box.checked = s.soundOn;
    sound.state.textContent = s.soundOn ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    effects.box.checked = s.effectsOn;
    effects.state.textContent = s.effectsOn ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    showPercent(Math.round(s.volume * 100));
    // Sound off disables the dependent controls but keeps their values.
    for (const c of [music.box, effects.box, slider]) c.disabled = !s.soundOn;
    music.box.checked = s.musicOn;
    music.state.textContent = s.musicOn ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    contrast.box.checked = s.highContrast;
    contrast.state.textContent = s.highContrast ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    plain.box.checked = s.plainFont;
    plain.state.textContent = s.plainFont ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    for (const size of TEXT_SIZES) {
      const r = radios.get(size);
      if (r) r.checked = size === s.textSize;
    }
  };

  // Takes the panel off the page without telling anyone.
  const remove = (): void => {
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
  };

  const close = (): void => {
    if (closed) return;
    closed = true;
    const active = doc.activeElement;
    const ours = !active || active === doc.body || root.contains(active);
    saveVolume(); // closing mid-drag must not lose the last value
    remove();
    opts.onClose();
    if (previous?.isConnected && ours) previous.focus?.(); // only if focus is still ours
  };

  listen(done, 'click', close);

  // A radio group is one Tab stop: the checked radio.
  const checkedRadio = (): HTMLInputElement =>
    TEXT_SIZES.map((s) => radios.get(s) as HTMLInputElement).find((r) => r.checked) ??
    (radios.get('normal') as HTMLInputElement);

  // Focus order: Less motion (unless disabled), text size, sound, music, effects, volume, contrast, plain font, Done.
  const ring = (): Focusable[] =>
    [less.box, checkedRadio(), sound.box, music.box, effects.box, slider, contrast.box, plain.box, done].filter(
      (e) => !e.disabled,
    ) as Focusable[];

  listen(doc, 'keydown', (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = ring();
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    const active = doc.activeElement;
    const outside = !active || !items.includes(active as Focusable);
    if (e.shiftKey && (outside || active === first)) {
      e.preventDefault();
      // Done is always in view; a scroll here would only jolt the list behind it.
      last.focus({ preventScroll: true });
    } else if (!e.shiftKey && (outside || active === last)) {
      e.preventDefault();
      first.focus();
    }
  });

  // A throw here leaves the caller no handle to close with, so the panel goes before the error does.
  try {
    update(opts.settings);
    host.appendChild(root);
    (ring()[0] ?? done).focus();
  } catch (error) {
    remove();
    throw error;
  }

  return { root, close, update };
}
