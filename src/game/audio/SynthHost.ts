/**
 * SynthHost: plays code-made cues and a looping pad on Web Audio.
 * No Phaser imports. The host alone creates and closes the AudioContext, and
 * only inside unlock(), which must be called from a user gesture.
 */
import type { BigBangCueRecipe } from '../../core/audio/bigbangCue';
import { MASTER_CAP, MIN_REDUCED_ATTACK_S, clampMaster } from '../../core/audio/mix';
import type { ProgressNoteRecipe } from '../../core/audio/progressNotes';
import type { StringNoteRecipe } from '../../core/audio/stringNotes';
import type { CueRecipe, PadRecipe, ScheduledLayer } from '../../core/audio/recipes';
import type { WormholeCueRecipe } from '../../core/audio/wormholeCue';

/** The slice of the Web Audio API the host uses (so tests can fake it). */
export interface AudioParamLike {
  value: number;
  setValueAtTime(value: number, time: number): unknown;
  linearRampToValueAtTime(value: number, time: number): unknown;
  cancelScheduledValues(time: number): unknown;
}
export interface AudioNodeLike {
  connect(dest: AudioNodeLike): unknown;
  disconnect(): void;
}
export interface GainNodeLike extends AudioNodeLike {
  readonly gain: AudioParamLike;
}
export interface SourceNodeLike extends AudioNodeLike {
  onended: (() => void) | null;
  start(when?: number): void;
  stop(when?: number): void;
}
export interface OscillatorNodeLike extends SourceNodeLike {
  type: string;
  readonly frequency: AudioParamLike;
}
export interface BufferSourceNodeLike extends SourceNodeLike {
  buffer: unknown;
  loop: boolean;
}
export interface AudioBufferLike {
  getChannelData(channel: number): Float32Array;
}
export interface AudioContextLike {
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly state: string;
  readonly destination: AudioNodeLike;
  createGain(): GainNodeLike;
  createOscillator(): OscillatorNodeLike;
  createBufferSource(): BufferSourceNodeLike;
  createBuffer(channels: number, length: number, sampleRate: number): AudioBufferLike;
  resume(): Promise<void>;
  /** Optional so older fakes still fit; real contexts always have it. */
  suspend?(): Promise<void>;
  close(): Promise<void>;
}

export interface SynthHostOptions {
  createContext: () => AudioContextLike;
}

/** Anything the synth can play as a one-shot cue. */
export type PlayableCue =
  | CueRecipe
  | BigBangCueRecipe
  | StringNoteRecipe
  | ProgressNoteRecipe
  | WormholeCueRecipe;

export type CueListener = (recipe: PlayableCue, info: { played: boolean; reduced: boolean }) => void;

const FADE_S = 0.25;
const STOP_PAD_S = 0.05;
/** Ramp length when a cue group is stopped early: short, but long enough to avoid a click. */
export const GROUP_STOP_FADE_S = 0.2;
const NOISE_SECONDS = 2;
const MAX_LIVE_VOICES = 32;

interface LiveVoice {
  readonly source: SourceNodeLike;
  readonly gain: GainNodeLike;
  /** Set for cue voices started with a group, so the group can be faded out together. */
  readonly group?: string;
}

interface ActivePad {
  readonly recipe: PadRecipe;
  readonly bus: GainNodeLike;
  readonly voices: LiveVoice[];
}

export class SynthHost {
  private ctx: AudioContextLike | null = null;
  private master: GainNodeLike | null = null;
  private enabled = true;
  private volume = 1;
  private musicEnabled = true;
  private effectsEnabled = true;
  private destroyed = false;
  private hidden = false;
  private suspendedByUs = false;
  private pad: ActivePad | null = null;
  private wantedPad: PadRecipe | null = null;
  private readonly live = new Set<LiveVoice>();
  private readonly listeners = new Set<CueListener>();
  private readonly noise = new Map<string, AudioBufferLike>();

  constructor(private readonly opts: SynthHostOptions) {}

  /** Create (once) and resume the context. Call from a user gesture. */
  async unlock(): Promise<void> {
    if (this.destroyed) return;
    if (!this.ctx) {
      const ctx = this.opts.createContext();
      try {
        const master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        this.ctx = ctx;
        this.master = master;
        this.rampMaster(this.targetMaster());
      } catch (err) {
        // Never keep or leak a half-built context: close it and allow a retry.
        this.ctx = null;
        this.master = null;
        ctx.close().catch(() => {});
        throw err;
      }
    }
    const ctx = this.ctx;
    await ctx.resume();
    if (this.destroyed || this.ctx !== ctx) return;
    if (this.wantedPad && !this.pad && this.musicEnabled) this.startPad(this.wantedPad);
  }

  /** Subscribe to cue requests (for captions). Returns the unsubscribe. */
  onCue(fn: CueListener): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  /**
   * Play a cue. Dropped (no sound) while locked, suspended, disabled or
   * destroyed; listeners are still told, with played=false, so captions work.
   */
  cue(recipe: PlayableCue, opts: { reduced?: boolean; group?: string } = {}): void {
    if (this.destroyed) return;
    const reduced = opts.reduced === true;
    const ctx = this.ctx;
    const played = ctx !== null && ctx.state === 'running' && this.enabled && this.effectsEnabled && this.master !== null;
    for (const fn of [...this.listeners]) {
      try {
        fn(recipe, { played, reduced });
      } catch {
        // one bad listener must not stop the cue or the others
      }
    }
    if (!played || !ctx || !this.master) return;
    const now = ctx.currentTime;
    for (const s of this.schedule(recipe, reduced)) this.playLayer(ctx, this.master, s, now, opts.group);
  }

  /**
   * Fade out every live voice started with this group over GROUP_STOP_FADE_S, then stop
   * and disconnect it. A ramp, never a hard cut. No-op while locked or destroyed.
   */
  stopGroup(group: string): void {
    const ctx = this.ctx;
    if (this.destroyed || !ctx) return;
    const t = ctx.currentTime;
    const end = t + GROUP_STOP_FADE_S;
    for (const v of this.live) {
      if (v.group !== group) continue;
      v.gain.gain.cancelScheduledValues(t);
      v.gain.gain.setValueAtTime(v.gain.gain.value, t);
      v.gain.gain.linearRampToValueAtTime(0, end);
      try {
        v.source.stop(end + STOP_PAD_S);
      } catch {
        // already stopped
      }
    }
  }

  /** Same rule as scheduleFor (reduced attacks raised to the floor), for any PlayableCue. */
  private schedule(recipe: PlayableCue, reduced: boolean): ScheduledLayer[] {
    const layers = reduced ? (recipe.reducedLayers ?? recipe.layers) : recipe.layers;
    return layers.map((layer) => ({
      layer,
      start: layer.start,
      env: reduced ? { ...layer.env, attack: Math.max(layer.env.attack, MIN_REDUCED_ATTACK_S) } : layer.env,
    }));
  }

  /** Crossfade to a pad (null fades out). The same id is a no-op. */
  setPad(recipe: PadRecipe | null): void {
    if (this.destroyed) return;
    if ((this.wantedPad?.id ?? null) === (recipe?.id ?? null)) return;
    this.wantedPad = recipe;
    this.fadeOutPad();
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (recipe && this.musicEnabled) this.startPad(recipe);
  }

  /** Sound on/off setting: fades, never cuts. */
  setEnabled(on: boolean): void {
    if (this.destroyed || this.enabled === on) return;
    this.enabled = on;
    if (this.master) this.rampMaster(this.targetMaster());
    if (on) this.resumeIfOurs();
  }

  /** Volume 0..1 scales the master gain, never above MASTER_CAP. NaN counts as 0. */
  setVolume(v: number): void {
    if (this.destroyed) return;
    this.volume = Number.isNaN(v) ? 0 : Math.min(1, Math.max(0, v));
    if (this.master) this.rampMaster(this.targetMaster());
  }

  /** Music setting: fades the pad out, or brings the wanted pad back. */
  setMusicEnabled(on: boolean): void {
    if (this.destroyed || this.musicEnabled === on) return;
    this.musicEnabled = on;
    if (!on) {
      this.fadeOutPad();
    } else if (this.wantedPad && !this.pad && this.ctx?.state === 'running') {
      this.startPad(this.wantedPad);
    }
  }

  /** Effects setting: cues are dropped while off (listeners get played:false). */
  setEffectsEnabled(on: boolean): void {
    if (this.destroyed) return;
    this.effectsEnabled = on;
  }

  /**
   * Page visibility. Hidden suspends the context (only a running one, and we remember
   * that we did it); visible resumes it, but only when sound is on.
   */
  setHidden(hidden: boolean): void {
    if (this.destroyed || this.hidden === hidden) return;
    this.hidden = hidden;
    const ctx = this.ctx;
    if (!ctx) return;
    if (hidden) {
      if (ctx.state === 'running' && ctx.suspend) {
        this.suspendedByUs = true;
        ctx.suspend().catch(() => {});
      }
    } else {
      this.resumeIfOurs();
    }
  }

  private resumeIfOurs(): void {
    const ctx = this.ctx;
    if (!ctx || !this.suspendedByUs || this.hidden || !this.enabled) return;
    this.suspendedByUs = false;
    ctx
      .resume()
      .then(() => {
        if (this.destroyed || this.ctx !== ctx) return;
        if (this.wantedPad && !this.pad && this.musicEnabled) this.startPad(this.wantedPad);
      })
      .catch(() => {});
  }

  private targetMaster(): number {
    return this.enabled ? MASTER_CAP * this.volume : 0;
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    for (const v of [...this.live]) this.release(v, true);
    this.live.clear();
    for (const v of this.pad?.voices ?? []) this.release(v, true);
    this.pad?.bus.disconnect();
    this.pad = null;
    this.wantedPad = null;
    this.master?.disconnect();
    this.master = null;
    const ctx = this.ctx;
    this.ctx = null;
    this.noise.clear();
    this.listeners.clear();
    if (ctx) ctx.close().catch(() => {});
  }

  private rampMaster(target: number): void {
    const ctx = this.ctx;
    const g = this.master?.gain;
    if (!ctx || !g) return;
    const t = ctx.currentTime;
    g.cancelScheduledValues(t);
    g.setValueAtTime(clampMaster(g.value), t);
    g.linearRampToValueAtTime(clampMaster(target), t + FADE_S);
  }

  private playLayer(
    ctx: AudioContextLike,
    dest: AudioNodeLike,
    s: ScheduledLayer,
    now: number,
    group?: string,
  ): void {
    const { layer, env } = s;
    while (this.live.size >= MAX_LIVE_VOICES) {
      const oldest = this.live.values().next().value;
      if (!oldest) break;
      this.release(oldest, true);
      this.live.delete(oldest);
    }
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(dest);
    let source: SourceNodeLike;
    if (layer.kind === 'tone') {
      const osc = ctx.createOscillator();
      osc.type = layer.wave;
      const t0 = now + s.start;
      osc.frequency.setValueAtTime(layer.freq, t0);
      if (layer.freqEnd !== undefined) {
        osc.frequency.linearRampToValueAtTime(layer.freqEnd, t0 + env.attack + env.hold + env.release);
      }
      source = osc;
    } else {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer(ctx, layer.colour);
      src.loop = true;
      source = src;
    }
    const t0 = now + s.start;
    const peak = Math.min(1, Math.max(0, layer.gain));
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(peak, t0 + env.attack);
    gain.gain.setValueAtTime(peak, t0 + env.attack + env.hold);
    const end = t0 + env.attack + env.hold + env.release;
    gain.gain.linearRampToValueAtTime(0, end);
    source.connect(gain);
    const voice: LiveVoice = group === undefined ? { source, gain } : { source, gain, group };
    this.live.add(voice);
    source.onended = () => {
      this.release(voice, false);
      this.live.delete(voice);
    };
    source.start(t0);
    source.stop(end + STOP_PAD_S);
  }

  private startPad(recipe: PadRecipe): void {
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(master);
    const t = ctx.currentTime;
    bus.gain.setValueAtTime(0, t);
    bus.gain.linearRampToValueAtTime(Math.min(1, Math.max(0, recipe.gain)), t + recipe.fadeIn);
    const voices: LiveVoice[] = [];
    const per = 1 / Math.max(1, recipe.freqs.length);
    for (const f of recipe.freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      const gain = ctx.createGain();
      gain.gain.value = per;
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t);
      voices.push({ source: osc, gain });
    }
    this.pad = { recipe, bus, voices };
  }

  private fadeOutPad(): void {
    const ctx = this.ctx;
    const pad = this.pad;
    if (!ctx || !pad) return;
    this.pad = null;
    const t = ctx.currentTime;
    const end = t + pad.recipe.fadeOut;
    pad.bus.gain.cancelScheduledValues(t);
    pad.bus.gain.setValueAtTime(pad.bus.gain.value, t);
    pad.bus.gain.linearRampToValueAtTime(0, end);
    let remaining = pad.voices.length;
    for (const v of pad.voices) {
      this.live.add(v);
      v.source.onended = () => {
        this.release(v, false);
        this.live.delete(v);
        remaining -= 1;
        if (remaining === 0) pad.bus.disconnect();
      };
      v.source.stop(end + STOP_PAD_S);
    }
    if (pad.voices.length === 0) pad.bus.disconnect();
  }

  /** Disconnect a voice; optionally stop it first. Safe to call twice. */
  private release(v: LiveVoice, stop: boolean): void {
    v.source.onended = null;
    if (stop) {
      try {
        v.source.stop();
      } catch {
        // already stopped
      }
    }
    v.source.disconnect();
    v.gain.disconnect();
  }

  private noiseBuffer(ctx: AudioContextLike, colour: 'white' | 'pink' | 'brown'): AudioBufferLike {
    const cached = this.noise.get(colour);
    if (cached) return cached;
    const len = Math.floor(ctx.sampleRate * NOISE_SECONDS);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      if (colour === 'white') data[i] = white;
      else if (colour === 'brown') {
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.5;
      } else {
        last = 0.9 * last + 0.1 * white;
        data[i] = last * 3;
      }
    }
    this.noise.set(colour, buf);
    return buf;
  }
}
