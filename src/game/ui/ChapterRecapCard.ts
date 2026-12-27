import { recapCalendarLine, type ChapterRecap } from '../../core/chapterRecap';
import { uiFont } from '../../core/uiScale';
import { tagLabel } from './FactCardView';
import { bodyFontStack, displayFontCss } from './fonts';

let nextId = 0;

const HC = 'html[data-high-contrast="true"]';

/**
 * The fact card's look (T-1962; FACT_CARD_CSS). It travels inside the card, so it leaves the page
 * with it. The first rule stretches the card's slot: in a shrink-to-fit slot the card would only be
 * as wide as its longest line. The padding also keeps scrolled lines clear of the Menu button in
 * small windows.
 */
const RECAP_CARD_CSS = `
section[aria-label="Fact card"] > div:has(> .chapter-recap) { align-self: stretch; }
.chapter-recap { box-sizing: border-box; width: min(32em, 100%); margin: 0 auto; padding: min(1em, 3vw) min(1.25em, 3vw); text-align: left; line-height: 1.4; overflow-wrap: break-word; background: #1b2540; color: #e8eefc; border: 2px solid #7f9cf0; border-radius: 16px; box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55); }
.chapter-recap__heading { margin: 0 0 0.35em; line-height: 1.2; color: #ffe9a8; }
.chapter-recap__calendar { margin: 0 0 0.4em; color: #c3cae3; }
.chapter-recap__list { margin: 0; padding-left: 1.1em; }
.chapter-recap__item { margin-top: 0.4em; }
${HC} .chapter-recap { background: #000000; color: #ffffff; border-color: #ffffff; box-shadow: none; }
${HC} .chapter-recap__heading, ${HC} .chapter-recap__calendar { color: #ffffff; }
`;

/** DOM card listing what a chapter taught: a heading and one line per fact, tier in words. No motion. */
export class ChapterRecapCard {
  readonly element: HTMLElement;
  private destroyed = false;

  constructor(parent: HTMLElement, recap: ChapterRecap) {
    const doc = parent.ownerDocument;
    const id = ++nextId;
    const el = doc.createElement('section');
    el.className = 'chapter-recap';
    el.id = `chapter-recap-${id}`;
    el.style.fontFamily = bodyFontStack();
    el.style.pointerEvents = 'auto';

    const heading = doc.createElement('h2');
    heading.className = 'chapter-recap__heading';
    heading.id = `chapter-recap-heading-${id}`;
    heading.textContent = recap.heading;
    heading.style.fontFamily = displayFontCss();
    heading.style.fontSize = uiFont(1.5);
    el.setAttribute('aria-labelledby', heading.id);

    const list = doc.createElement('ul');
    list.className = 'chapter-recap__list';
    for (const item of recap.items) {
      const li = doc.createElement('li');
      li.className = `chapter-recap__item chapter-recap__item--${item.tag}`;
      li.dataset.factId = item.factId;
      li.textContent = `${item.title} (${tagLabel(item.tag)})`;
      li.style.fontSize = uiFont(1.0625);
      list.append(li);
    }

    const style = doc.createElement('style');
    style.textContent = RECAP_CARD_CSS;

    el.append(style, heading, list);
    parent.append(el);
    this.element = el;

    // Lazy: keeps the calendar data out of the entry chunk (T-0926 does the same).
    void Promise.all([import('../../core/chapterOpening'), import('../../story/chapters')])
      .then(([{ chapterOpening }, { CHAPTERS }]) => {
        if (this.destroyed) return;
        const chapter = CHAPTERS.find((c) => c.id === recap.chapterId);
        const calendar = chapter ? chapterOpening(chapter).calendar : null;
        if (!calendar) return;
        const p = doc.createElement('p');
        p.className = 'chapter-recap__calendar';
        p.textContent = recapCalendarLine(calendar);
        p.style.fontSize = uiFont(1.0625);
        list.before(p);
      })
      .catch(() => {});
  }

  /** Removes the card; safe to call twice. */
  destroy(): void {
    this.destroyed = true;
    this.element.remove();
  }
}
