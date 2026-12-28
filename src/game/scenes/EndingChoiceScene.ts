import Phaser from 'phaser';
import type { FateOption, FateQuestionId } from '../../story/endingChoices';
import type { EndingChoiceSceneData } from '../Director';
import { uiRootFor } from '../ui/uiRoot';
import type { EndingChoicePanel } from '../ui/EndingChoicePanel';
import type { EndingsFoundList } from '../ui/EndingsFoundList';
import { bodyFontStack } from '../ui/fonts';
import { uiFont } from '../../core/uiScale';
import { SceneKey } from './keys';
import { REDUCED_MOTION_REGISTRY_KEY, readReducedMotion } from '../reducedMotionRead';
import { starSkyCss } from './storyBeat';

const HC = 'html[data-high-contrast="true"]';
/** Side room that keeps the column clear of Menu (top right) and Privacy (bottom right). */
const CORNER = 'calc(3.5rem * var(--ui-scale, 1) + 2rem)';

/**
 * The sky behind the column (T-2050), top layer first: a dimmer under the words, the stars, two soft
 * clouds and wide rings of light. Painted on the scroller itself, so it stays put as it scrolls, and
 * from its border box, so no seam shows in the clear strips the sound caption adds as borders.
 */
const SKY = [
  'radial-gradient(ellipse 45% 55% at 50% 40%, rgba(11, 14, 42, 0.65), transparent 100%)',
  starSkyCss(90, 1966),
  'radial-gradient(ellipse 45% 40% at 8% 92%, rgba(229, 138, 200, 0.16), transparent 100%)',
  'radial-gradient(ellipse 45% 45% at 94% 12%, rgba(169, 212, 245, 0.16), transparent 100%)',
  'radial-gradient(circle at 50% 45%, rgba(138, 110, 255, 0.24) 0, transparent 22vmax, ' +
    'rgba(183, 155, 255, 0.2) 25vmax, transparent 28vmax, transparent 33vmax, ' +
    'rgba(169, 212, 245, 0.18) 36vmax, transparent 39vmax, transparent 45vmax, ' +
    'rgba(183, 155, 255, 0.15) 49vmax, transparent 54vmax)',
].join(', ');

/**
 * The choice screen's look (T-1966): a starry navy sky with rings of light behind a centred column.
 * The column stays clear of the corner buttons at every scroll position; small windows give the
 * left side back to the text.
 */
export const ENDING_CHOICE_CSS = `
.ending-choice { box-sizing: border-box; display: flex; flex-direction: column; align-items: center; justify-content: safe center; padding: 1rem ${CORNER}; scrollbar-color: #7f9cf0 transparent; background-color: #0B0E2A; background-image: ${SKY}; background-origin: border-box; background-repeat: no-repeat; }
.ending-choice > div { flex: 0 0 auto; width: 100%; max-width: 46em; }
@media (max-width: 1023px) { .ending-choice { padding-left: 0.75rem; } }
${HC} .ending-choice { background: #000000; scrollbar-color: #ffffff transparent; }
`;

/**
 * The chapter 12 fate choice: one or two questions, each with a teach card, then either an ending
 * or on with the Phase Transition story. Static DOM text, no timer and no wrong answer.
 * The panel, list and question data load on demand, so the entry chunk stays small.
 */
interface Mods {
  readonly Panel: typeof EndingChoicePanel;
  readonly List: typeof EndingsFoundList;
  readonly questions: typeof import('../../story/endingChoices').FATE_QUESTIONS;
  readonly start: FateQuestionId;
}

export class EndingChoiceScene extends Phaser.Scene {
  private root?: HTMLElement;
  /** The question comes first and the found strip after it, in the page as on screen. */
  private panelSlot?: HTMLElement;
  private listSlot?: HTMLElement;
  private panel?: EndingChoicePanel;
  private list?: EndingsFoundList;
  private done = false;
  private generation = 0;
  private previousFocus: Element | null = null;
  private mods?: Mods;
  private reduced = false;
  private readonly changeEvent = `changedata-${REDUCED_MOTION_REGISTRY_KEY}`;

  constructor() {
    super(SceneKey.EndingChoice);
  }

  create(data: EndingChoiceSceneData): void {
    this.teardown();
    this.done = false;
    this.mods = undefined;
    const gen = ++this.generation;
    this.previousFocus = document.activeElement;
    this.reduced = this.resolveReduced(data);
    this.registry.events.off(this.changeEvent, this.onReducedMotionChanged, this);
    this.registry.events.on(this.changeEvent, this.onReducedMotionChanged, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    // The panel loads late and can mount under the pause menu (T-2037).
    this.events.on(Phaser.Scenes.Events.RESUME, this.onResume, this);

    const root = document.createElement('div');
    root.className = 'ending-choice';
    Object.assign(root.style, {
      position: 'absolute',
      inset: '0',
      // Below the Menu button (10): at 10 this full-window screen, added later, covered it.
      zIndex: '9',
      pointerEvents: 'auto',
      overflowY: 'auto',
      color: '#fff',
      fontFamily: bodyFontStack(),
      fontSize: uiFont(1.25),
    });
    const style = document.createElement('style');
    style.textContent = ENDING_CHOICE_CSS;
    const panelSlot = document.createElement('div');
    const listSlot = document.createElement('div');
    root.append(style, panelSlot, listSlot);
    uiRootFor(this.game).el.append(root);
    this.root = root;
    this.panelSlot = panelSlot;
    this.listSlot = listSlot;
    this.mount(data, gen, root).catch(() => {
      // The pieces could not load: never leave the child stuck, carry on with the story.
      if (gen !== this.generation || this.done) return;
      this.done = true;
      data.onDone();
    });
  }

  private async mount(data: EndingChoiceSceneData, gen: number, root: HTMLElement): Promise<void> {
    const [panel, list, choices] = await Promise.all([
      import('../ui/EndingChoicePanel'),
      import('../ui/EndingsFoundList'),
      import('../../story/endingChoices'),
    ]);
    // A shutdown or restart while loading leaves nothing to mount.
    if (gen !== this.generation || this.root !== root || !this.listSlot) return;
    this.mods = {
      Panel: panel.EndingChoicePanel,
      List: list.EndingsFoundList,
      questions: choices.FATE_QUESTIONS,
      start: choices.FATE_START,
    };
    this.list = new this.mods.List(this.listSlot, data.found);
    this.ask(data, this.mods.start);
  }

  private ask(data: EndingChoiceSceneData, id: FateQuestionId): void {
    const slot = this.panelSlot;
    const mods = this.mods;
    if (!slot || !mods) return;
    this.panel?.destroy();
    this.panel = new mods.Panel(slot, mods.questions[id], {
      reducedMotion: this.reduced,
      onChoose: (option) => this.choose(data, option),
    });
  }

  /** Registry value when set, else the OS preference or the saved setting. */
  private resolveReduced(data: EndingChoiceSceneData): boolean {
    if (typeof this.registry.get(REDUCED_MOTION_REGISTRY_KEY) === 'boolean') {
      return readReducedMotion(this.registry);
    }
    return readReducedMotion(this.registry) || data.reducedMotion;
  }

  /** The pause menu has closed: the panel takes the focus it did not take under it. */
  private onResume(): void {
    this.panel?.takeFocus();
  }

  private onReducedMotionChanged(_parent: unknown, value: unknown): void {
    if (typeof value === 'boolean') this.reduced = value;
  }

  private choose(data: EndingChoiceSceneData, option: FateOption): void {
    if (this.done) return;
    const outcome = option.outcome;
    if (outcome.kind === 'question') {
      this.ask(data, outcome.question);
      return;
    }
    this.done = true;
    if (outcome.kind === 'ending') data.onEnding(outcome.ending);
    else data.onDone();
  }

  private teardown(): void {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.off(Phaser.Scenes.Events.RESUME, this.onResume, this);
    this.generation++;
    this.registry.events.off(this.changeEvent, this.onReducedMotionChanged, this);
    this.mods = undefined;
    this.panel?.destroy();
    this.panel = undefined;
    this.list?.destroy();
    this.list = undefined;
    this.root?.remove();
    this.root = undefined;
    this.panelSlot = undefined;
    this.listSlot = undefined;
    const back = this.previousFocus as (HTMLElement & { isConnected?: boolean }) | null;
    this.previousFocus = null;
    if (back && back.isConnected && typeof back.focus === 'function') back.focus();
  }
}
