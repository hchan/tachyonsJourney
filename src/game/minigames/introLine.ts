import { uiFont } from '../../core/uiScale';
import type { MiniGameSpec } from '../../story/types';

/**
 * Adds the concept line (`spec.intro`) as a `<p data-mini-intro>` to `parent` and returns it.
 * Adds nothing and returns null when the intro is missing or blank. Call it before appending the
 * how-to-play text so the intro reads first. `ownAttr` also tags the node with a game's own data
 * attribute. No listeners: the node leaves with its parent on teardown.
 */
export function introLine(
  spec: Pick<MiniGameSpec, 'intro'>,
  parent: HTMLElement,
  ownAttr?: string,
): HTMLElement | null {
  const text = spec.intro?.trim();
  if (!text) return null;
  const p = document.createElement('p');
  p.setAttribute('data-mini-intro', '');
  if (ownAttr !== undefined) p.setAttribute(ownAttr, '');
  p.style.cssText = `margin:0 auto 6px;max-width:720px;font-size:${uiFont(1)};`;
  p.textContent = spec.intro ?? '';
  parent.append(p);
  return p;
}
