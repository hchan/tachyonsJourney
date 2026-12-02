import { recapCalendarLine, type ChapterRecap } from '../../core/chapterRecap';
import { uiFont } from '../../core/uiScale';
import { tagLabel } from './FactCardView';
import { bodyFontStack, displayFontStack } from './fonts';

let nextId = 0;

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
    heading.style.fontFamily = displayFontStack();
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

    el.append(heading, list);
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
