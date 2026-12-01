import type { Settings, TextSize } from '../../story/types';

/** Accessible settings dialog. DOM only: takes values, reports one-field patches. */

export const SETTINGS_TEXT = {
  title: 'Settings',
  lessMotion: 'Less motion',
  osReduced: 'Your device already asks for less motion.',
  textSize: 'Text size',
  music: 'Music',
  highContrast: 'High contrast',
  done: 'Done',
  on: 'On',
  off: 'Off',
} as const;

export const TEXT_SIZE_LABELS: Readonly<Record<TextSize, string>> = {
  normal: 'Normal',
  large: 'Large',
  huge: 'Huge',
};

const TEXT_SIZES: readonly TextSize[] = ['normal', 'large', 'huge'];
const HIT = '2.75rem'; // 44px at the default size, scales with text size.

export interface SettingsPanelOptions {
  settings: Settings;
  osPrefersReduced: boolean;
  onChange(patch: Partial<Settings>): void;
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
  root.style.padding = '1rem';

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
    i.style.width = '1.5rem';
    i.style.height = '1.5rem';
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
  note.hidden = !opts.osPrefersReduced;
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
      if (radio.checked) opts.onChange({ textSize: size });
    });
  }
  root.appendChild(group);

  const music = checkbox(SETTINGS_TEXT.music, (v) => opts.onChange({ musicOn: v }));
  const contrast = checkbox(SETTINGS_TEXT.highContrast, (v) => opts.onChange({ highContrast: v }));

  const done = doc.createElement('button');
  done.type = 'button';
  done.textContent = SETTINGS_TEXT.done;
  done.style.minHeight = HIT;
  done.style.minWidth = HIT;
  root.appendChild(done);

  const update = (s: Settings): void => {
    const forced = opts.osPrefersReduced;
    less.box.checked = forced || s.reducedMotion;
    less.box.disabled = forced;
    less.state.textContent = less.box.checked ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    music.box.checked = s.musicOn;
    music.state.textContent = s.musicOn ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    contrast.box.checked = s.highContrast;
    contrast.state.textContent = s.highContrast ? SETTINGS_TEXT.on : SETTINGS_TEXT.off;
    for (const size of TEXT_SIZES) {
      const r = radios.get(size);
      if (r) r.checked = size === s.textSize;
    }
  };

  const close = (): void => {
    if (closed) return;
    closed = true;
    for (const c of cleanups) c();
    cleanups.length = 0;
    root.remove();
    opts.onClose();
    previous?.focus?.();
  };

  listen(done, 'click', close);

  // A radio group is one Tab stop: the checked radio.
  const checkedRadio = (): HTMLInputElement =>
    TEXT_SIZES.map((s) => radios.get(s) as HTMLInputElement).find((r) => r.checked) ??
    (radios.get('normal') as HTMLInputElement);

  // Focus order: Less motion (unless disabled), text size, music, contrast, Done.
  const ring = (): Focusable[] =>
    [less.box, checkedRadio(), music.box, contrast.box, done].filter(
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
      last.focus();
    } else if (!e.shiftKey && (outside || active === last)) {
      e.preventDefault();
      first.focus();
    }
  });

  update(opts.settings);
  host.appendChild(root);
  (ring()[0] ?? done).focus();

  return { root, close, update };
}
