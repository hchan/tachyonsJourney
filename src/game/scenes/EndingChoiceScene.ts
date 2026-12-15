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

    const root = document.createElement('div');
    Object.assign(root.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '10',
      pointerEvents: 'auto',
      overflowY: 'auto',
      color: '#fff',
      background: 'rgba(0, 0, 0, 0.75)',
      fontFamily: bodyFontStack(),
      fontSize: uiFont(1.25),
    });
    uiRootFor(this.game).el.append(root);
    this.root = root;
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
    if (gen !== this.generation || this.root !== root) return;
    this.mods = {
      Panel: panel.EndingChoicePanel,
      List: list.EndingsFoundList,
      questions: choices.FATE_QUESTIONS,
      start: choices.FATE_START,
    };
    this.list = new this.mods.List(root, data.found);
    this.ask(data, this.mods.start);
  }

  private ask(data: EndingChoiceSceneData, id: FateQuestionId): void {
    const root = this.root;
    const mods = this.mods;
    if (!root || !mods) return;
    this.panel?.destroy();
    this.panel = new mods.Panel(root, mods.questions[id], {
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
    this.generation++;
    this.registry.events.off(this.changeEvent, this.onReducedMotionChanged, this);
    this.mods = undefined;
    this.panel?.destroy();
    this.panel = undefined;
    this.list?.destroy();
    this.list = undefined;
    this.root?.remove();
    this.root = undefined;
    const back = this.previousFocus as (HTMLElement & { isConnected?: boolean }) | null;
    this.previousFocus = null;
    if (back && back.isConnected && typeof back.focus === 'function') back.focus();
  }
}
