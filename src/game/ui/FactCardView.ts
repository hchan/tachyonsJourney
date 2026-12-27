import type { FactCard, FactTag } from '../../story/types';
import { termSpans } from '../../core/termSpans';
import type { GlossaryEntry } from '../../story/glossary';
import { uiFont } from '../../core/uiScale';
import { starSkyCss } from '../scenes/storyBeat';
import { bodyFontStack, displayFontCss } from './fonts';

const TAG_LABELS: Record<FactTag, string> = {
  established: 'Established',
  'best-idea': 'Best idea',
  'what-if': 'What if',
};

const TAG_HINTS: Record<FactTag, string> = {
  established: 'Scientists have tested this many times.',
  'best-idea': 'The best explanation we have so far.',
  'what-if': 'A fun what-if question, not a known fact.',
};

/** Visible tier label for a fact tag (content-science rule). */
export function tagLabel(tag: FactTag): string {
  return TAG_LABELS[tag];
}

/** One short kid-friendly sentence explaining the tier. */
export function tagHint(tag: FactTag): string {
  return TAG_HINTS[tag];
}

let nextId = 0;

const STAR_COUNT = 90;
const STAR_SEED = 1940;

const HC = 'html[data-high-contrast="true"]';

/**
 * The card's look (T-1940), matching the dialogs of index.html. It travels inside the card, so it
 * leaves the page with it. Widths are in `em`, so lines stay short at every text size. The word
 * list sits beside the fact when there is room for two columns, and under it when there is not.
 * The `clamp` picks the card's width the same way: wide from 47em of room (two 21em columns, the
 * gap and the padding), else the width of one column.
 * The sky shows only on the facts screen (ResultScene's "Fact card" region): in the chapter 12
 * panel the card sits among other controls.
 */
export const FACT_CARD_CSS = `
.fact-card { box-sizing: border-box; display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-start; gap: 1em 2em; width: min(32em, 100%); margin: 0.5em 0; padding: min(1em, 3vw) min(1.25em, 3vw); text-align: left; line-height: 1.4; overflow-wrap: break-word; background: #1b2540; color: #e8eefc; border: 2px solid #7f9cf0; border-radius: 16px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55); }
.fact-card:has(> .fact-card__words) { width: clamp(32em, calc((100% - 47em) * 999), 58em); max-width: 100%; }
section[aria-label="Fact card"] .fact-card { margin: 0 auto; }
.fact-card__main, .fact-card__words { flex: 1 1 21em; min-width: 0; max-width: 27em; }
.fact-card__tag { display: inline-flex; align-items: center; gap: 0.4em; margin: 0 0.6em 0 0; padding: 0 0.7em; border: 2px solid currentColor; border-radius: 999px; font-weight: bold; }
.fact-card__tag::before { content: ""; box-sizing: border-box; width: 0.65em; height: 0.65em; border: 2px solid currentColor; border-radius: 50%; }
.fact-card--established .fact-card__tag { background: #1d4a45; color: #c9f5df; }
.fact-card--established .fact-card__tag::before { background: currentColor; }
.fact-card--best-idea .fact-card__tag { background: #4a4128; color: #ffe9a8; }
.fact-card--best-idea .fact-card__tag::before { background: linear-gradient(90deg, currentColor 50%, transparent 50%); }
.fact-card--what-if .fact-card__tag { background: #3f3472; color: #e6dbff; }
.fact-card__hint { display: inline-block; vertical-align: middle; margin: 0.2em 0; color: #c3cae3; }
.fact-card__title { margin: 0.5em 0 0.35em; line-height: 1.2; color: #ffe9a8; }
.fact-card__body { margin: 0; }
.fact-card__words { box-sizing: border-box; padding: min(0.8em, 2vw); border-radius: 12px; background: #131b38; }
.fact-card__words-title { margin: 0; font-size: 1.05em; line-height: 1.25; }
.fact-card__words-list { margin: 0; padding-left: 1.1em; font-size: 0.9em; line-height: 1.4; }
.fact-card__words-list li { margin-top: 0.4em; }
.fact-card__words-list strong { color: #ffe9a8; }
.fact-card__sky { display: none; }
section[aria-label="Fact card"] .fact-card__sky { display: block; position: fixed; inset: 0; z-index: -1; pointer-events: none; background-color: rgba(28, 40, 92, 0.45); }
${HC} .fact-card, ${HC} .fact-card__words { background: #000000; color: #ffffff; border-color: #ffffff; box-shadow: none; }
${HC} .fact-card__tag { background: #ffffff; color: #000000; border-color: #ffffff; }
${HC} .fact-card__hint, ${HC} .fact-card__title, ${HC} .fact-card__words-list strong { color: #ffffff; }
${HC} section[aria-label="Fact card"] .fact-card__sky { display: none; }
`;

/** DOM card showing a fact's title, body and its visible tier label. */
export class FactCardView {
  readonly element: HTMLElement;

  constructor(parent: HTMLElement, card: FactCard, glossary?: readonly GlossaryEntry[]) {
    const doc = parent.ownerDocument;
    const el = doc.createElement('article');
    el.className = `fact-card fact-card--${card.tag}`;
    el.id = `fact-card-${++nextId}`;
    el.dataset.factId = card.id;
    el.setAttribute('aria-label', `${tagLabel(card.tag)}: ${card.title}`);
    el.style.fontFamily = bodyFontStack();
    el.style.pointerEvents = 'auto';

    const label = doc.createElement('p');
    label.className = 'fact-card__tag';
    label.textContent = tagLabel(card.tag);

    // Visible, not a title tooltip: touch, keyboard and screen-reader users get it too.
    const hint = doc.createElement('p');
    hint.className = 'fact-card__hint';
    hint.textContent = tagHint(card.tag);
    hint.style.fontFamily = bodyFontStack();
    hint.style.fontSize = uiFont(1.0625);

    const title = doc.createElement('h2');
    title.className = 'fact-card__title';
    title.textContent = card.title;
    title.style.fontFamily = displayFontCss();

    const body = doc.createElement('p');
    body.className = 'fact-card__body';
    body.textContent = card.body;

    const style = doc.createElement('style');
    style.textContent = FACT_CARD_CSS;

    // Decoration only: still stars behind the card, hidden from screen readers.
    const sky = doc.createElement('div');
    sky.className = 'fact-card__sky';
    sky.setAttribute('aria-hidden', 'true');
    sky.style.backgroundImage = starSkyCss(STAR_COUNT, STAR_SEED);

    const main = doc.createElement('div');
    main.className = 'fact-card__main';
    main.append(label, hint, title, body);

    el.append(style, sky, main);

    parent.append(el);
    this.element = el;
    // The Word book data is lazy-loaded so it stays out of the entry chunk.
    this.wordsReady = (
      glossary ? Promise.resolve(glossary) : import('../../story/glossary').then((m) => m.GLOSSARY)
    ).then((g) => {
      if (!this.destroyed) this.addWords(doc, card, g);
    });
  }

  /** Resolves once the "Words on this card" list has been added (or skipped). */
  readonly wordsReady: Promise<void>;
  private destroyed = false;

  private addWords(doc: Document, card: FactCard, glossary: readonly GlossaryEntry[]): void {
    const found = termSpans(
      `${card.title} ${card.body}`,
      glossary.map((g) => g.term),
    );
    if (found.length === 0) return;
    const words = doc.createElement('section');
    words.className = 'fact-card__words';
    const heading = doc.createElement('h3');
    heading.className = 'fact-card__words-title';
    heading.textContent = 'Words on this card';
    const list = doc.createElement('ul');
    list.className = 'fact-card__words-list';
    for (const f of found) {
      const g = glossary.find((x) => x.term === f.term);
      if (!g) continue;
      const li = doc.createElement('li');
      const term = doc.createElement('strong');
      term.textContent = `${g.term}:`;
      const meaning = doc.createElement('span');
      meaning.textContent = ` ${g.meaning}`;
      li.append(term, meaning);
      list.append(li);
    }
    words.append(heading, list);
    this.element.append(words);
  }

  destroy(): void {
    this.destroyed = true;
    this.element.remove();
  }
}
