import Phaser from 'phaser';
import { resolveEnding } from '../../story/endings';
import type { Ending } from '../../story/endings';
import type { EndingId } from '../../story/types';
import { HIT_CSS, uiFont } from '../../core/uiScale';
import { uiRootFor } from '../ui/uiRoot';
import { SceneKey } from './keys';

export interface EndingSceneData {
  readonly ending?: EndingId | null;
}

export interface EndingDom {
  readonly root: HTMLElement;
  readonly button: HTMLButtonElement;
}

/**
 * Build the credits-style DOM for one ending (readable text is DOM, not canvas).
 * Static: no animation, so reduced motion needs no special case.
 */
export function buildEndingDom(
  doc: Document,
  ending: Ending,
  onBack: () => void,
  textSize = 'normal',
): EndingDom {
  const root = doc.createElement('section');
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', 'The ending');
  root.dataset['ending'] = ending.id;
  root.dataset['textSize'] = textSize;
  Object.assign(root.style, {
    position: 'absolute',
    inset: '0',
    zIndex: '10',
    pointerEvents: 'auto',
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
    fontFamily: 'sans-serif',
    fontSize: uiFont(1.25),
  });

  const heading = doc.createElement('h1');
  heading.textContent = ending.title;
  root.appendChild(heading);

  for (const line of ending.lines) {
    const p = doc.createElement('p');
    p.textContent = line;
    root.appendChild(p);
  }

  const note = doc.createElement('p');
  note.textContent = `${ending.tag === 'what-if' ? 'What-if: ' : ''}${ending.note}`;
  note.style.opacity = '0.85';
  root.appendChild(note);

  const button = doc.createElement('button');
  button.type = 'button';
  button.style.minWidth = HIT_CSS;
  button.style.minHeight = HIT_CSS;
  button.textContent = 'Back to title';
  button.addEventListener('click', onBack);
  root.appendChild(button);

  return { root, button };
}

/** Shows the ending (Phase 1: always the canonical one) and returns to the title. */
export class EndingScene extends Phaser.Scene {
  private dom?: EndingDom;
  private onBack?: () => void;

  constructor() {
    super(SceneKey.Ending);
  }

  create(data: EndingSceneData = {}): void {
    const ending = resolveEnding(data.ending);
    this.onBack = () => this.scene.start(SceneKey.Title);
    this.dom = buildEndingDom(document, ending, this.onBack);
    uiRootFor(this.game).el.append(this.dom.root);
    this.dom.button.focus();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.teardown, this);
  }

  private teardown(): void {
    if (this.dom && this.onBack) this.dom.button.removeEventListener('click', this.onBack);
    this.dom?.root.remove();
    this.dom = undefined;
    this.onBack = undefined;
  }
}
