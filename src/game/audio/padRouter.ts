/**
 * Routes Director flow events to the synth's ambient pad. A chapter selects its
 * pad; title and ending fade it out. The synth crossfades, ignores a repeat of
 * the same pad, waits for unlock, and honours the music, sound and volume settings.
 */
import { CHAPTER_PADS } from '../../core/audio/pads';
import type { PadRecipe } from '../../core/audio/recipes';
import type { ChapterId } from '../../story/types';
import type { SynthHost } from './SynthHost';

/** Structural copy of the Director's FlowEvent, so audio never imports the Director. */
export type PadFlowEvent =
  | { readonly kind: 'chapter'; readonly chapterId: ChapterId }
  | { readonly kind: 'title' }
  | { readonly kind: 'ending' };

export interface PadRouterOptions {
  director: { onFlowChange(fn: (e: PadFlowEvent) => void): () => void };
  synth: Pick<SynthHost, 'setPad'>;
}

export interface PadRouter {
  destroy(): void;
}

export function connectPadRouter({ director, synth }: PadRouterOptions): PadRouter {
  const onFlow = (e: PadFlowEvent): void => {
    if (e.kind === 'chapter') {
      const pad: PadRecipe | undefined = CHAPTER_PADS[e.chapterId];
      synth.setPad(pad ?? null);
    } else {
      synth.setPad(null);
    }
  };
  const off = director.onFlowChange(onFlow);
  let destroyed = false;
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      off();
    },
  };
}
