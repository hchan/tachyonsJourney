/** Fake AudioContext for node-env tests. Records every param value and node state. */
import type {
  AudioBufferLike,
  AudioContextLike,
  AudioNodeLike,
  AudioParamLike,
  BufferSourceNodeLike,
  GainNodeLike,
  OscillatorNodeLike,
} from './SynthHost';

export class FakeParam implements AudioParamLike {
  /** Every value ever set or ramped to. */
  readonly history: number[] = [0];
  private v = 0;
  get value(): number {
    return this.v;
  }
  set value(x: number) {
    this.v = x;
    this.history.push(x);
  }
  setValueAtTime(x: number): void {
    this.value = x;
  }
  linearRampToValueAtTime(x: number): void {
    this.value = x;
  }
  cancelScheduledValues(): void {}
  get peak(): number {
    return Math.max(...this.history);
  }
}

export class FakeNode implements AudioNodeLike {
  connected = false;
  constructor(readonly ctx: FakeAudioContext) {
    ctx.nodes.push(this);
  }
  connect(): void {
    this.connected = true;
  }
  disconnect(): void {
    this.connected = false;
  }
}

export class FakeGain extends FakeNode implements GainNodeLike {
  readonly gain = new FakeParam();
}

class FakeSourceBase extends FakeNode {
  onended: (() => void) | null = null;
  started = false;
  stopped = false;
  stopAt: number | null = null;
  start(): void {
    this.started = true;
  }
  stop(when?: number): void {
    this.stopAt = when ?? this.ctx.currentTime;
    if (when === undefined) this.stopped = true;
  }
  /** Fire ended if the stop time has passed. */
  tick(now: number): void {
    if (this.started && !this.stopped && this.stopAt !== null && this.stopAt <= now) {
      this.stopped = true;
      this.onended?.();
    }
  }
}

export class FakeOscillator extends FakeSourceBase implements OscillatorNodeLike {
  type = 'sine';
  readonly frequency = new FakeParam();
}

export class FakeBufferSource extends FakeSourceBase implements BufferSourceNodeLike {
  buffer: unknown = null;
  loop = false;
}

export class FakeAudioContext implements AudioContextLike {
  currentTime = 0;
  sampleRate = 100;
  state: string = 'suspended';
  closed = false;
  readonly nodes: FakeNode[] = [];
  readonly destination: AudioNodeLike = new FakeNode(this);

  createGain(): FakeGain {
    return new FakeGain(this);
  }
  createOscillator(): FakeOscillator {
    return new FakeOscillator(this);
  }
  createBufferSource(): FakeBufferSource {
    return new FakeBufferSource(this);
  }
  createBuffer(_channels: number, length: number): AudioBufferLike {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  resume(): Promise<void> {
    this.state = 'running';
    return Promise.resolve();
  }
  close(): Promise<void> {
    this.closed = true;
    this.state = 'closed';
    return Promise.resolve();
  }

  get gains(): FakeGain[] {
    return this.nodes.filter((n): n is FakeGain => n instanceof FakeGain);
  }
  get sources(): FakeSourceBase[] {
    return this.nodes.filter((n): n is FakeSourceBase => n instanceof FakeSourceBase);
  }
  /** Advance time and end every source whose stop time has passed. */
  advance(seconds: number): void {
    this.currentTime += seconds;
    for (const s of this.sources) s.tick(this.currentTime);
  }
  /** Nodes other than the destination that are still connected. */
  get liveNodes(): FakeNode[] {
    return this.nodes.filter((n) => n !== this.destination && n.connected);
  }
}
