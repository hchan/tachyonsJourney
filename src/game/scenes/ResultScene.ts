import Phaser from 'phaser';
import type { Chapter, FactCard } from '../../story/types';
import type { StepSceneData } from '../Director';
import { uiRootFor } from '../ui/uiRoot';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { chapterRecap } from '../../core/chapterRecap';
import { ChapterRecapCard } from '../ui/ChapterRecapCard';
import { FactCardView } from '../ui/FactCardView';
import { bodyFontStack } from '../ui/fonts';
import { otherModalOpen } from '../ui/modalOpen';
import { SceneKey } from './keys';

/** Resolve fact ids against the chapter's facts, in order. Missing ids are skipped. */
export function resolveFacts(
  chapter: Pick<Chapter, 'facts'>,
  factIds: readonly string[],
): FactCard[] {
  const out: FactCard[] = [];
  for (const id of factIds) {
    const card = chapter.facts.find((f) => f.id === id);
    if (card) out.push(card);
  }
  return out;
}

/** Pure sequencer: one card at a time, then `onDone` exactly once. */
export class FactSequence {
  private index = 0;
  private finished = false;

  constructor(
    private readonly cards: readonly FactCard[],
    private readonly onDone: () => void,
  ) {}

  /** The card to show now, or undefined when finished. */
  get current(): FactCard | undefined {
    return this.finished ? undefined : this.cards[this.index];
  }
  get isLast(): boolean {
    return this.index >= this.cards.length - 1;
  }
  get buttonLabel(): string {
    return this.isLast ? 'Continue' : 'Next';
  }
  /** Starts: an empty list finishes at once. */
  start(): void {
    if (this.cards.length === 0) this.finish();
  }
  /** Next card, or finish after the last. Ignored once finished. */
  next(): void {
    if (this.finished) return;
    if (this.isLast) this.finish();
    else this.index += 1;
  }
  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    this.onDone();
  }
}

let nextPositionId = 0;

/** True when no later step of the chapter is a facts step. */
export function isLastFactsStep(chapter: Pick<Chapter, 'steps'>, stepIndex: number): boolean {
  return !chapter.steps.slice(stepIndex + 1).some((s) => s.kind === 'facts');
}

/** The visible position line, e.g. "Fact 2 of 3". */
export function factPositionText(n: number, m: number): string {
  return `Fact ${n} of ${m}`;
}

/** The bits of a Phaser keydown event the key handler uses. */
interface KeyRepeatEvent {
  repeat?: boolean;
  originalEvent?: { repeat?: boolean };
  preventDefault?(): void;
}

/**
 * A focused button, link or field keeps its own Enter and Space. Advancing on them would move
 * focus to the card's button, which the same key's keypress then clicks.
 */
function isControl(el: Element | null): boolean {
  return /^(A|BUTTON|INPUT|SELECT|SUMMARY|TEXTAREA)$/.test(el?.tagName ?? '');
}

/** Shows a facts step's cards one at a time, then calls `data.onDone()` once. DOM text, static. */
export class ResultScene extends Phaser.Scene {
  private root?: HTMLElement;
  private button?: HTMLButtonElement;
  private view?: FactCardView;
  private position?: HTMLElement;
  private recap?: ChapterRecapCard;
  private seq?: FactSequence;
  private onNext?: () => void;
  private keyHandler?: (e?: KeyRepeatEvent) => void;
  private buttonKeyHandler?: (e: KeyboardEvent) => void;
  private prevFocus?: HTMLElement;

  constructor() {
    super(SceneKey.Result);
  }

  create(data: StepSceneData): void {
    this.teardown();
    const facts = data.step.kind === 'facts' ? resolveFacts(data.chapter, data.step.factIds) : [];
    const seq = new FactSequence(facts, data.onDone);
    this.seq = seq;
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    if (facts.length === 0) {
      seq.start();
      return;
    }

    const doc = document;
    this.prevFocus = (doc.activeElement as HTMLElement | null) ?? undefined;
    const root = doc.createElement('section');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Fact card');
    Object.assign(root.style, {
      position: 'absolute',
      inset: '0',
      // Below the Menu button (10): at 10 this full-window card, added later, covered it (T-1961).
      zIndex: '9',
      pointerEvents: 'auto',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      // `safe` keeps the top of a tall card reachable when the column overflows and scrolls.
      justifyContent: 'safe center',
      gap: '1rem',
      padding: '2rem',
      overflowY: 'auto',
      textAlign: 'center',
      color: '#fff',
      background: 'rgba(0, 0, 0, 0.75)',
      fontFamily: bodyFontStack(),
      fontSize: uiFont(1.25),
    });
    const button = doc.createElement('button');
    button.type = 'button';
    button.style.minWidth = HIT_CSS;
    button.style.minHeight = HIT_CSS;
    // A button does not inherit the card's font size: give it the Menu label's (T-1965).
    button.style.fontSize = uiFont(1);
    uiRootFor(this.game).el.append(root);
    this.root = root;
    this.button = button;
    // Persistent slot and live line: screen readers announce text changes in a region that already exists.
    const slot = doc.createElement('div');
    const pos = doc.createElement('p');
    pos.className = 'fact-position';
    pos.setAttribute('aria-live', 'polite');
    pos.setAttribute('aria-atomic', 'true');
    // The visible "Fact n of m" text; the button is described by this span only, not the hidden title.
    const label = doc.createElement('span');
    label.id = `fact-position-${++nextPositionId}`;
    // Visually hidden title inside the one live line, so a screen reader hears the new card too.
    const announce = doc.createElement('span');
    announce.className = 'fact-position__title';
    Object.assign(announce.style, {
      position: 'absolute',
      width: '1px',
      height: '1px',
      overflow: 'hidden',
      whiteSpace: 'nowrap',
      margin: '-1px',
      clipPath: 'inset(50%)',
      border: '0',
      padding: '0',
    });
    pos.append(label, announce);
    // Persistent recap slot between the card and the button, so the button stays last (Tab order, layout).
    const recapSlot = doc.createElement('div');
    root.append(slot, pos, recapSlot);
    this.position = pos;
    button.setAttribute('aria-describedby', label.id);

    const lastFactsStep = isLastFactsStep(data.chapter, data.stepIndex);
    const render = (): void => {
      this.view?.destroy();
      this.view = undefined;
      this.recap?.destroy();
      this.recap = undefined;
      const card = seq.current;
      if (!card) return;
      this.view = new FactCardView(slot, card);
      label.textContent = factPositionText(facts.indexOf(card) + 1, facts.length);
      let spoken = `: ${card.title}`;
      if (seq.isLast && lastFactsStep) {
        const recap = chapterRecap(data.chapter);
        if (recap) {
          this.recap = new ChapterRecapCard(recapSlot, recap);
          spoken += `. ${recap.heading}`;
        }
      }
      announce.textContent = spoken;
      button.textContent = seq.buttonLabel;
      // Do not move the focused button: a move plus re-focus makes screen readers re-read it.
      if (button.parentElement !== root) root.append(button);
      // Leave focus in an open dialog (pause menu, settings); this scene's root is not aria-modal.
      // The button is at the bottom: focusing it must not scroll the card's top out of view.
      if (!otherModalOpen(doc)) button.focus({ preventScroll: true });
      root.scrollTop = 0;
    };
    this.onNext = () => {
      seq.next();
      render();
    };
    button.addEventListener('click', this.onNext);
    // A held Enter/Space on the focused button repeats keydown, and the browser turns it into clicks.
    this.buttonKeyHandler = (ev) => {
      if (ev.repeat && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar')) {
        ev.preventDefault();
      }
    };
    button.addEventListener('keydown', this.buttonKeyHandler);
    // A focused button already turns Enter/Space into a click: let that be the only path.
    this.keyHandler = (e) => {
      if (e?.repeat === true || e?.originalEvent?.repeat === true) return;
      const active = doc.activeElement;
      if (active === button || isControl(active)) return;
      // The next screen may focus a button before this key's keypress arrives, which would
      // press it (T-1873).
      e?.preventDefault?.();
      this.onNext?.();
    };
    const kb = this.input.keyboard;
    kb?.on('keydown-ENTER', this.keyHandler);
    kb?.on('keydown-SPACE', this.keyHandler);
    render();
  }

  private teardown(): void {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    if (this.button && this.onNext) this.button.removeEventListener('click', this.onNext);
    if (this.button && this.buttonKeyHandler) {
      this.button.removeEventListener('keydown', this.buttonKeyHandler);
    }
    if (this.keyHandler) {
      const kb = this.input?.keyboard;
      kb?.off('keydown-ENTER', this.keyHandler);
      kb?.off('keydown-SPACE', this.keyHandler);
    }
    const prev = this.prevFocus;
    const active = typeof document === 'undefined' ? null : document.activeElement;
    const focusLost =
      typeof document !== 'undefined' &&
      (!active || active === document.body || (this.root?.contains?.(active) ?? false));
    this.view?.destroy();
    this.recap?.destroy();
    this.position?.remove();
    this.root?.remove();
    if (prev && prev.isConnected && focusLost) prev.focus();
    this.prevFocus = undefined;
    this.buttonKeyHandler = undefined;
    this.view = undefined;
    this.recap = undefined;
    this.position = undefined;
    this.root = undefined;
    this.button = undefined;
    this.onNext = undefined;
    this.keyHandler = undefined;
    this.seq = undefined;
  }
}
