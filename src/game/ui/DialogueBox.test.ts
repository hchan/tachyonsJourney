import { describe, expect, it } from 'vitest';
import { DialogueBox } from './DialogueBox';

// Minimal fake DOM: vitest runs in node here and jsdom is not a dependency.
class FakeEl {
  style: Record<string, string> = {};
  attrs: Record<string, string> = {};
  kids: FakeEl[] = [];
  parent: FakeEl | null = null;
  className = '';
  tabIndex = 0;
  textContent = '';
  constructor(public ownerDocument: { createElement: (t: string) => FakeEl }) {}
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...c: FakeEl[]): void {
    for (const k of c) {
      k.parent = this;
      this.kids.push(k);
    }
  }
  addEventListener(): void {}
  removeEventListener(): void {}
  focus(): void {}
  remove(): void {
    this.parent?.kids.splice(this.parent.kids.indexOf(this), 1);
    this.parent = null;
  }
}

describe('DialogueBox', () => {
  it('is a bottom overlay above the canvas and is removed on destroy', () => {
    const doc = { createElement: () => new FakeEl(doc) };
    const parent = new FakeEl(doc);
    const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
    const st = (box.element as unknown as FakeEl).style;
    expect(st.position).toBe('absolute');
    expect(st.pointerEvents).toBe('auto');
    expect(st.bottom).toBeDefined();
    expect(Number(st.zIndex)).toBeGreaterThanOrEqual(2);
    expect(parent.kids).toHaveLength(1);
    box.destroy();
    expect(parent.kids).toHaveLength(0);
  });

  it('shows display names and hides the narrator label', () => {
    const mk = (speaker: string, text: string) => {
      const doc = { createElement: () => new FakeEl(doc) };
      const parent = new FakeEl(doc);
      const box = new DialogueBox(parent as unknown as HTMLElement, { reducedMotion: true, onDone: () => {} });
      box.show([{ speaker, text }] as never);
      const kids = (box.element as unknown as FakeEl).kids as [FakeEl, FakeEl];
      return kids;
    };
    const [girlLabel, girlLive] = mk('girl-tachyon', 'Hey you!!');
    expect(girlLabel.textContent).toBe('Girl Tachyon');
    expect(girlLive.textContent).toBe('Girl Tachyon: Hey you!!');
    const [narLabel, narLive] = mk('narrator', 'Once upon a time.');
    expect(narLabel.textContent).toBe('');
    expect(narLabel.style.display).toBe('none');
    expect(narLive.textContent).toBe('Once upon a time.');
  });
});
