import { MiniGameScene } from './MiniGameScene';
import type { MiniGameSpec } from '../../story/types';

export const PLACEHOLDER_SCENE_KEY = 'minigame-placeholder';

export interface PlaceholderDom {
  readonly root: HTMLElement;
  readonly done: HTMLButtonElement;
}

/** Builds the stand-in UI as DOM text (screen readers, zoom). Pure given a document. */
export function buildPlaceholderDom(
  doc: Document,
  spec: MiniGameSpec,
  onDone: () => void,
): PlaceholderDom {
  const root = doc.createElement('div');
  root.setAttribute('data-placeholder-minigame', '');
  root.style.cssText =
    'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#fff;font:20px sans-serif;text-align:center;padding:24px;';
  const mission = doc.createElement('p');
  mission.textContent = `Mission: ${spec.mission}`;
  const how = doc.createElement('p');
  how.textContent = `How to play: ${spec.howToPlay}`;
  const done = doc.createElement('button');
  done.type = 'button';
  done.textContent = 'Done';
  done.style.cssText = 'font:inherit;padding:10px 24px;';
  done.addEventListener('click', onDone);
  root.appendChild(mission);
  root.appendChild(how);
  root.appendChild(done);
  return { root, done };
}

/** Stands in for unbuilt chapters (and the missing chapter 10). Done always wins. */
export class PlaceholderMiniGame extends MiniGameScene {
  constructor() {
    super(PLACEHOLDER_SCENE_KEY);
  }

  protected build(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const { root, done } = buildPlaceholderDom(document, this.miniInit.spec, () => this.win());
    parent.append(this.trackDom(root));
    done.focus();
  }

  protected resetAttempt(): void {
    // Nothing to reset: the placeholder cannot fail.
  }
}
