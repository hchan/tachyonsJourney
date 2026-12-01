import { MiniGameScene } from './MiniGameScene';
import type { MiniGameSpec } from '../../story/types';

export const PLACEHOLDER_SCENE_KEY = 'minigame-placeholder';

export interface PlaceholderDom {
  readonly root: HTMLElement;
  readonly continueButton: HTMLButtonElement;
}

/** Builds the stand-in UI as DOM text (screen readers, zoom). Pure given a document. */
export function buildPlaceholderDom(
  doc: Document,
  spec: MiniGameSpec,
  onContinue: () => void,
): PlaceholderDom {
  const root = doc.createElement('div');
  root.setAttribute('data-placeholder-minigame', '');
  root.style.cssText =
    'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;color:#fff;font:20px sans-serif;text-align:center;padding:24px;';
  const mission = doc.createElement('p');
  mission.textContent = `Mission: ${spec.mission}`;
  const soon = doc.createElement('p');
  soon.textContent = 'This game is coming soon.';
  const continueButton = doc.createElement('button');
  continueButton.type = 'button';
  continueButton.textContent = 'Continue';
  continueButton.style.cssText = 'font:inherit;padding:10px 24px;';
  continueButton.addEventListener('click', onContinue);
  root.appendChild(mission);
  root.appendChild(soon);
  root.appendChild(continueButton);
  return { root, continueButton };
}

/** Stands in for unbuilt chapters (and the missing chapter 10). Continue reports skipped. */
export class PlaceholderMiniGame extends MiniGameScene {
  constructor() {
    super(PLACEHOLDER_SCENE_KEY);
  }

  protected build(): void {
    const parent = this.game.canvas.parentElement ?? document.body;
    const { root, continueButton } = buildPlaceholderDom(document, this.miniInit.spec, () =>
      this.unavailable(),
    );
    parent.append(this.trackDom(root));
    continueButton.focus();
  }

  protected resetAttempt(): void {
    // Nothing to reset: the placeholder cannot fail.
  }
}
