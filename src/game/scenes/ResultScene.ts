import Phaser from 'phaser';
import type { FactCard, MiniGameResult } from '../../story/types';
import { FactCardView } from '../ui/FactCardView';
import { bodyFontStack, displayFontStack } from '../ui/fonts';
import { SceneKey } from './keys';

/** Scene event emitted once when the child chooses to continue. */
export const RESULT_CONTINUE_EVENT = 'result-continue';

export interface ResultSceneData {
  /** Absent when the chapter has no mini-game result to show. */
  readonly result?: MiniGameResult;
  /** The chapter's fact cards, shown after the outcome. */
  readonly facts?: readonly FactCard[];
  /** Called once on continue; the Director decides what scene follows. */
  readonly onContinue?: () => void;
}

/** Kind, encouraging outcome text. Nobody loses: a skip is just a different road. */
export function outcomeText(result?: MiniGameResult): { title: string; body: string } {
  if (result?.outcome === 'skipped') {
    return { title: 'On we go!', body: 'You can try this one again any time. Here is what it was about.' };
  }
  if (result) return { title: 'Well done!', body: 'You did it. Here is what you found out.' };
  return { title: 'Here is what we learned', body: 'A few things worth remembering.' };
}

export type ResultStage = 'outcome' | 'facts';

/** Pure stage logic: outcome first, then the fact card(s), then continue exactly once. */
export class ResultFlow {
  private stage: ResultStage = 'outcome';
  private done = false;

  constructor(
    private readonly facts: readonly FactCard[],
    private readonly onContinue: () => void,
  ) {}

  get current(): ResultStage {
    return this.stage;
  }
  /** Label for the single action button. */
  get actionLabel(): string {
    return this.stage === 'outcome' && this.facts.length > 0 ? 'See the fact' : 'Continue';
  }
  /** Moves on one step. Returns true if this call finished the scene. */
  advance(): boolean {
    if (this.done) return false;
    if (this.stage === 'outcome' && this.facts.length > 0) {
      this.stage = 'facts';
      return false;
    }
    this.done = true;
    this.onContinue();
    return true;
  }
}

/** Shows the outcome, then the fact card(s), then continues. Text is DOM, static (reduced-motion safe). */
export class ResultScene extends Phaser.Scene {
  private root?: HTMLElement;
  private button?: HTMLButtonElement;
  private cards: FactCardView[] = [];
  private flow?: ResultFlow;
  private onClick?: () => void;

  constructor() {
    super(SceneKey.Result);
  }

  create(data: ResultSceneData = {}): void {
    const facts = data.facts ?? [];
    this.flow = new ResultFlow(facts, () => {
      data.onContinue?.();
      this.events.emit(RESULT_CONTINUE_EVENT);
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.teardown, this);

    const doc = document;
    const root = doc.createElement('section');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', 'Result');
    Object.assign(root.style, {
      position: 'absolute',
      inset: '0',
      zIndex: '10',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '1rem',
      padding: '2rem',
      overflowY: 'auto',
      textAlign: 'center',
      color: '#fff',
      background: 'rgba(0, 0, 0, 0.75)',
      fontFamily: bodyFontStack(),
      fontSize: '1.25rem',
    });
    const heading = doc.createElement('h1');
    heading.style.fontFamily = displayFontStack();
    const text = doc.createElement('p');
    heading.setAttribute('aria-live', 'polite');
    const button = doc.createElement('button');
    button.type = 'button';
    root.append(heading, text);
    document.body.append(root);
    this.root = root;
    this.button = button;

    const render = (): void => {
      const flow = this.flow;
      if (!flow) return;
      if (flow.current === 'outcome') {
        const o = outcomeText(data.result);
        heading.textContent = o.title;
        text.textContent = o.body;
      } else {
        heading.textContent = 'Fact card';
        text.textContent = '';
        for (const card of facts) this.cards.push(new FactCardView(root, card));
      }
      button.textContent = flow.actionLabel;
      root.append(button);
      button.focus();
    };
    this.onClick = () => {
      if (!this.flow?.advance()) render();
    };
    button.addEventListener('click', this.onClick);
    render();
  }

  private teardown(): void {
    this.events.off(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
    this.events.off(Phaser.Scenes.Events.DESTROY, this.teardown, this);
    if (this.button && this.onClick) this.button.removeEventListener('click', this.onClick);
    for (const c of this.cards) c.destroy();
    this.cards = [];
    this.root?.remove();
    this.root = undefined;
    this.button = undefined;
    this.onClick = undefined;
    this.flow = undefined;
  }
}
