import { afterEach, describe, expect, it, vi } from 'vitest';
import { webgl2Available } from './webgl2Available';

/** A page whose canvases answer with `answer`, plus what was made and released. */
function page(answer: () => unknown = () => context()) {
  const getContext = vi.fn((id: string) => (id === 'webgl2' ? answer() : null));
  const createElement = vi.fn(() => ({ getContext }));
  return { createElement, getContext };
}

const loseContext = vi.fn();
const context = () => ({
  getExtension: (name: string) => (name === 'WEBGL_lose_context' ? { loseContext } : null),
});

afterEach(() => {
  loseContext.mockReset();
  vi.unstubAllGlobals();
});

describe('webgl2Available', () => {
  it('says yes and releases the context it made to ask', () => {
    expect(webgl2Available(page())).toBe(true);
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it('asks the current document when none is given', () => {
    const doc = page();
    vi.stubGlobal('document', doc);
    expect(webgl2Available()).toBe(true);
    expect(doc.getContext).toHaveBeenCalledWith('webgl2');
  });

  it('remembers a yes for the rest of the page', () => {
    const doc = page();
    expect(webgl2Available(doc)).toBe(true);
    expect(webgl2Available(doc)).toBe(true);
    expect(doc.createElement).toHaveBeenCalledOnce();
    expect(loseContext).toHaveBeenCalledOnce();
  });

  it('does not carry a yes over to another page', () => {
    expect(webgl2Available(page())).toBe(true);
    expect(webgl2Available(page(() => null))).toBe(false);
  });

  it('asks again after a no', () => {
    const answer = vi.fn<() => unknown>(() => context()).mockReturnValueOnce(null);
    const doc = page(answer);
    expect(webgl2Available(doc)).toBe(false);
    expect(webgl2Available(doc)).toBe(true);
    expect(answer).toHaveBeenCalledTimes(2);
  });

  it('says no without throwing, and asks again, when asking throws', () => {
    const answer = vi.fn<() => unknown>(() => context()).mockImplementationOnce(() => {
      throw new Error('no canvas');
    });
    const doc = page(answer);
    expect(webgl2Available(doc)).toBe(false);
    expect(webgl2Available(doc)).toBe(true);
  });

  it('says no where there is no document at all', () => {
    vi.stubGlobal('document', undefined);
    expect(webgl2Available()).toBe(false);
  });

  it('still says yes when the context cannot be released', () => {
    const broken = {
      getExtension: () => {
        throw new Error('no extensions');
      },
    };
    expect(webgl2Available(page(() => broken))).toBe(true);
    expect(webgl2Available(page(() => ({})))).toBe(true);
  });
});
