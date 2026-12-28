import { HIT_CSS, uiFont } from '../../core/uiScale';
import type { FateOption, FateQuestion } from '../../story/endingChoices';
import { FactCardView } from './FactCardView';
import { otherModalOpen } from './modalOpen';

/** DOM panel for one chapter 12 "fate" question. No score, no timer, no wrong answer. */

export const ENDING_CHOICE_TEXT = {
  region: 'Choose what happens next',
  optionsLabel: 'Choices',
  cardLabel: 'What scientists think',
  next: 'Continue',
} as const;

export interface EndingChoicePanelOptions {
  /** Called once, after the player has read the card and chosen Continue. */
  onChoose(option: FateOption): void;
  reducedMotion?: boolean;
}

const HC = 'html[data-high-contrast="true"]';

// The choice drawings (T-2050). One hand for all of them, so no answer looks like the better one:
// the same navy window and the same gold, pale blue and violet. No ids, so none can clash.
const GOLD = '#ffd866';
const BLUE = '#a9d4f5';
const VIOLET = '#b79bff';

/** A soft glowing ball with a shine on its upper left. */
const orb = (x: number, y: number, r: number, fill: string): string =>
  `<circle cx="${x}" cy="${y}" r="${r * 1.45}" fill="${fill}" opacity=".22"/>` +
  // The navy rim keeps balls apart where they huddle, in grey (high contrast) as well.
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="#0B0E2A" stroke-width="1.6"/>` +
  `<circle cx="${x - r * 0.32}" cy="${y - r * 0.34}" r="${r * 0.28}" fill="#fff" opacity=".75"/>`;

/** A thick line with round ends and corners. */
const line = (d: string, stroke: string, width: number): string =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;

/** A plump five-point star. */
const star = (x: number, y: number, r: number): string => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const d = i % 2 ? r * 0.52 : r;
    return `${(x + d * Math.cos(a)).toFixed(1)} ${(y + d * Math.sin(a)).toFixed(1)}`;
  });
  return `<path d="M${points.join('L')}Z" fill="${GOLD}" stroke="${GOLD}" stroke-width="${r * 0.3}" stroke-linejoin="round"/>`;
};

/** Small far-off stars. */
const specks = (...at: ReadonlyArray<readonly [number, number]>): string =>
  at.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.2" fill="#e8eefc" opacity=".7"/>`).join('');

/** A faint far-off star: four soft points and a little halo. */
const twinkle = (x: number, y: number, r: number): string =>
  `<circle cx="${x}" cy="${y}" r="${r * 1.5}" fill="${BLUE}" opacity=".12"/>` +
  `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z" fill="${BLUE}" stroke="${BLUE}" stroke-width="1.4" stroke-linejoin="round" opacity=".85"/>`;

const SNOW_ARM =
  line('M0 0V-19', BLUE, 4.5) +
  line('M-6 -17L0 -11L6 -17', BLUE, 3.5) +
  `<circle cy="-20" r="3" fill="${BLUE}"/>`;

const LOOP = 'M60 30C50 13 20 12 20 30C20 48 50 47 60 30C70 13 100 12 100 30C100 48 70 47 60 30Z';

/** What each choice means, by option id. */
const CHOICE_ART: Readonly<Record<string, string>> = {
  // Stays the same: the push goes on, just as hard on one side as on the other.
  'fate.q1.same':
    specks([34, 9], [86, 9], [34, 47], [86, 47]) +
    line('M50 23H70M50 34H70', GOLD, 5.5) +
    line('M39 28H14M23 19L14 28L23 37M81 28H106M97 19L106 28L97 37', VIOLET, 5),
  // Grows stronger: the same push, longer and thicker each time. No middle: space has none.
  'fate.q1.stronger':
    specks([19, 10], [46, 47], [60, 8], [10, 46]) +
    line('M8 28H20M15 23L20 28L15 33', VIOLET, 3) +
    line('M32 28H55M47 20L55 28L47 36', VIOLET, 5) +
    line('M69 28H110M97 15L110 28L97 41', VIOLET, 8),
  // Fades away, gravity wins: everything snuggles together.
  'fate.q1.fades':
    specks([12, 9], [108, 9], [14, 48], [106, 48]) +
    `<circle cx="60" cy="28" r="23" fill="${VIOLET}" opacity=".16"/>` +
    orb(52, 24, 10, GOLD) +
    orb(69, 27, 9, BLUE) +
    orb(58, 38, 8, VIOLET) +
    line('M8 28H27M21 21L28 28L21 35M112 28H93M99 21L92 28L99 35', VIOLET, 4),
  // Changes into something new: a drop of water, then a crystal of ice.
  'fate.q2.change':
    specks([9, 10], [48, 46], [112, 8], [111, 48]) +
    `<path d="M24 11C30 20 36 26 36 33a12 12 0 0 1-24 0c0-7 6-13 12-22Z" fill="${BLUE}"/>` +
    line('M18 33a6 6 0 0 0 5 6', '#fff', 2.5) +
    line('M42 29H54M49 24L55 29L49 34', GOLD, 4) +
    '<g transform="translate(85 28)">' +
    [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a})">${SNOW_ARM}</g>`).join('') +
    `<circle r="6" fill="${VIOLET}"/><circle r="2.5" fill="#fff"/></g>`,
  // Calm and quiet: a few faint stars, far apart, in a cool dark sky.
  'fate.q2.calm':
    specks([37, 9], [70, 47], [112, 10], [10, 44]) +
    twinkle(18, 17, 7.5) +
    twinkle(46, 40, 5.5) +
    twinkle(75, 15, 6) +
    twinkle(103, 36, 6.5),
  // New stars forever: a path with no end, with stars growing along it.
  'fate.q2.forever':
    specks([10, 10], [60, 8], [60, 50], [111, 46]) +
    `<path d="${LOOP}" fill="none" stroke="${VIOLET}" stroke-width="12" opacity=".22"/>` +
    line(LOOP, VIOLET, 4.5) +
    star(22, 24, 4) +
    star(47, 41, 4.5) +
    star(89, 18, 5.5),
};

/**
 * The question's look (T-1966): the question large, the choices equal in a row that wraps, and the
 * teach card centred under them. Size and place only: buttons keep the shared colours and states.
 * In very short windows the drawings shrink, so more of the next card shows.
 */
export const ENDING_CHOICE_PANEL_CSS = `
.ending-choice-panel { text-align: center; line-height: 1.4; }
.ending-choice-panel__kicker { margin: 0 0 0.5em; line-height: 1.25; color: #ffe9a8; }
.ending-choice-panel__question { max-width: 27em; margin: 0 auto 1.1em; font-size: 1.4em; font-weight: bold; line-height: 1.35; text-wrap: balance; color: #ffffff; }
.ending-choice-panel__choices { display: flex; flex-wrap: wrap; justify-content: center; align-items: stretch; gap: 0.8em; }
.ending-choice-panel__choices button { --ending-art: min(4.2em, 18vh, 6rem); position: relative; flex: 0 1 13em; padding: calc(var(--ending-art) + 0.9em) 0.7em 0.8em; line-height: 1.25; text-wrap: balance; }
.ending-choice-panel__art { position: absolute; top: 0.45em; left: 0.45em; right: 0.45em; height: var(--ending-art); border-radius: 8px; background: #0B0E2A; pointer-events: none; }
.ending-choice-panel__art svg { display: block; width: 100%; height: 100%; }
@media (min-width: 560px) and (max-height: 420px) { .ending-choice-panel__choices button { --ending-art: min(4.2em, 15vh, 6rem); flex-basis: 11.5em; padding-left: 0.4em; padding-right: 0.4em; } }
@media (max-height: 300px) { .ending-choice-panel__choices button { --ending-art: min(4.2em, 11vh, 6rem); } }
.ending-choice-panel__choices button:disabled .ending-choice-panel__art { opacity: 0.45; }
.ending-choice-panel .fact-card { margin: 1.1em auto 0; }
.ending-choice-panel__next { display: block; margin: 1em auto 0; padding: 0.6em 2em; }
${HC} .ending-choice-panel__kicker { color: #ffffff; }
${HC} .ending-choice-panel__art { background: #000000; filter: grayscale(1) brightness(1.35); }
`;

type Fn = (e: never) => void;
let nextId = 0;

export class EndingChoicePanel {
  readonly element: HTMLElement;
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly cleanups: Array<() => void> = [];
  private readonly card: HTMLElement;
  private readonly status: HTMLElement;
  private readonly heading: HTMLElement;
  private readonly next: HTMLButtonElement;
  private cardView: FactCardView | null = null;
  private picked: FateOption | null = null;
  private done = false;
  private destroyed = false;
  /** Set until the first choice has taken the focus. */
  private focusOwed = true;

  constructor(
    parent: HTMLElement,
    private readonly question: FateQuestion,
    private readonly opts: EndingChoicePanelOptions,
  ) {
    const doc = parent.ownerDocument;
    const uid = `ending-choice-${++nextId}`;
    const root = doc.createElement('section');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-labelledby', `${uid}-prompt`);
    root.dataset.motion = opts.reducedMotion ? 'reduced' : 'full';
    root.className = 'ending-choice-panel';
    root.style.padding = '0.5rem 0';
    root.style.boxSizing = 'border-box';
    root.style.fontSize = uiFont(1);
    root.style.pointerEvents = 'auto';

    const style = doc.createElement('style');
    style.textContent = ENDING_CHOICE_PANEL_CSS;

    const region = doc.createElement('h2');
    region.className = 'ending-choice-panel__kicker';
    region.textContent = ENDING_CHOICE_TEXT.region;
    region.tabIndex = -1;
    this.heading = region;
    region.style.fontSize = uiFont(1.1);
    const prompt = doc.createElement('p');
    prompt.id = `${uid}-prompt`;
    prompt.className = 'ending-choice-panel__question';
    prompt.textContent = question.prompt;
    root.append(style, region, prompt);

    const group = doc.createElement('div');
    group.className = 'ending-choice-panel__choices';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', ENDING_CHOICE_TEXT.optionsLabel);
    for (const option of question.options) {
      const b = doc.createElement('button');
      b.type = 'button';
      b.textContent = option.label;
      b.dataset.optionId = option.id;
      b.setAttribute('aria-pressed', 'false');
      b.style.minHeight = HIT_CSS;
      b.style.minWidth = HIT_CSS;
      b.style.fontSize = uiFont(1.2);
      const art = doc.createElement('span');
      art.className = 'ending-choice-panel__art';
      art.setAttribute('aria-hidden', 'true');
      art.innerHTML = `<svg viewBox="0 0 120 56" focusable="false">${CHOICE_ART[option.id] ?? ''}</svg>`;
      b.appendChild(art);
      this.listen(b, 'click', () => this.pick(option));
      this.listenNoRepeat(b);
      this.buttons.push(b);
      group.appendChild(b);
    }
    root.appendChild(group);

    // Polite live region: the teach card is read out without moving focus.
    this.status = doc.createElement('div');
    this.status.setAttribute('role', 'status');
    this.status.setAttribute('aria-live', 'polite');
    this.card = doc.createElement('div');
    this.card.setAttribute('role', 'group');
    this.card.setAttribute('aria-label', ENDING_CHOICE_TEXT.cardLabel);
    this.status.appendChild(this.card);
    root.appendChild(this.status);

    this.next = doc.createElement('button');
    this.next.type = 'button';
    this.next.className = 'ending-choice-panel__next';
    this.next.textContent = ENDING_CHOICE_TEXT.next;
    this.next.style.minHeight = HIT_CSS;
    this.next.style.minWidth = HIT_CSS;
    this.next.style.fontSize = uiFont(1.2);
    this.next.style.display = 'none';
    this.listen(this.next, 'click', () => this.finish());
    this.listenNoRepeat(this.next);
    root.appendChild(this.next);

    parent.appendChild(root);
    this.element = root;
    // The screen opens at the heading and question. A plain focus() would scroll to the first option,
    // past most of the question at large text in a small window (T-1976). A second question starts at
    // its top too, wherever the first one was left. Tab still scrolls to what it focuses.
    root.scrollIntoView?.({ block: 'start' });
    this.takeFocus();
  }

  /**
   * Gives the first choice the focus, once. Does nothing while a dialog such as the pause menu is
   * open (the panel can load under it, T-2037), so the scene calls this again when it resumes.
   */
  takeFocus(): void {
    if (!this.focusOwed || this.destroyed || otherModalOpen(this.element.ownerDocument)) return;
    this.focusOwed = false;
    this.buttons[0]?.focus({ preventScroll: true });
  }

  private listen(
    target: {
      addEventListener: (t: string, f: never) => void;
      removeEventListener: (t: string, f: never) => void;
    },
    type: string,
    fn: Fn,
  ): void {
    target.addEventListener(type, fn as never);
    this.cleanups.push(() => target.removeEventListener(type, fn as never));
  }

  /** A held Enter or Space must not re-press a button (pick, then skip past Continue). */
  private listenNoRepeat(target: HTMLButtonElement): void {
    this.listen(target, 'keydown', (e: KeyboardEvent) => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    });
  }

  private pick(option: FateOption): void {
    if (this.destroyed || this.done) return;
    this.picked = option;
    this.cardView?.destroy();
    this.cardView = new FactCardView(this.card, {
      id: option.id,
      title: option.label,
      body: option.card.body,
      tag: option.card.tag,
    });
    // The card appears at once: there is no motion to turn off, so reduced motion changes nothing here.
    // Focus the card so a screen reader reads it; Continue is the next Tab stop.
    const el = this.cardView.element;
    el.tabIndex = -1;
    el.focus();
    for (const b of this.buttons)
      b.setAttribute('aria-pressed', String(b.dataset.optionId === option.id));
    this.next.style.display = '';
  }

  private finish(): void {
    if (this.destroyed || this.done || !this.picked) return;
    this.done = true;
    // Matters on the ending path, where the panel stays until the scene closes. On the question path
    // ask() destroys this panel at once and the new panel focuses its first choice.
    this.heading.focus();
    for (const b of this.buttons) b.disabled = true;
    this.next.disabled = true;
    this.opts.onChoose(this.picked);
  }

  /** Removes nodes and listeners. The caller restores focus (the panel does not remember it). */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const c of this.cleanups) c();
    this.cleanups.length = 0;
    this.cardView?.destroy();
    this.cardView = null;
    this.element.remove();
  }
}
