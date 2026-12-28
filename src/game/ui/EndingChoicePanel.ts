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

/**
 * The question's look (T-1966): the question large, the choices equal in a row that wraps, and the
 * teach card centred under them. Size and place only: buttons keep the shared colours and states.
 */
export const ENDING_CHOICE_PANEL_CSS = `
.ending-choice-panel { text-align: center; line-height: 1.4; }
.ending-choice-panel__kicker { margin: 0 0 0.5em; line-height: 1.25; color: #ffe9a8; }
.ending-choice-panel__question { max-width: 27em; margin: 0 auto 1.1em; font-size: 1.4em; font-weight: bold; line-height: 1.35; text-wrap: balance; color: #ffffff; }
.ending-choice-panel__choices { display: flex; flex-wrap: wrap; justify-content: center; align-items: stretch; gap: 0.8em; }
.ending-choice-panel__choices button { flex: 0 1 13em; padding: 0.8em 0.7em; line-height: 1.25; text-wrap: balance; }
.ending-choice-panel .fact-card { margin: 1.1em auto 0; }
.ending-choice-panel__next { display: block; margin: 1em auto 0; padding: 0.6em 2em; }
${HC} .ending-choice-panel__kicker { color: #ffffff; }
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
