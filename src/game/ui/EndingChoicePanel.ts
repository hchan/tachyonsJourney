import { HIT_CSS, uiFont } from '../../core/uiScale';
import type { FateOption, FateQuestion } from '../../story/endingChoices';
import { FactCardView } from './FactCardView';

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
    root.style.padding = '1rem';
    root.style.boxSizing = 'border-box';
    root.style.fontSize = uiFont(1);
    root.style.pointerEvents = 'auto';

    const region = doc.createElement('h2');
    region.textContent = ENDING_CHOICE_TEXT.region;
    region.tabIndex = -1;
    this.heading = region;
    region.style.fontSize = uiFont(1.4);
    const prompt = doc.createElement('p');
    prompt.id = `${uid}-prompt`;
    prompt.textContent = question.prompt;
    root.append(region, prompt);

    const group = doc.createElement('div');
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
      b.style.display = 'block';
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
    this.buttons[0]?.focus();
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
