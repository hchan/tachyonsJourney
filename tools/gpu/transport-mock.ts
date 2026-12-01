// MockTransport: records calls, keeps a fake file store, and can simulate timeout, UTF-16
// output and ssh exit 255. Never connects anywhere. Fake-ssh test idea ported from
// tamingTheElements@2ff2ca5e7 (tools/ci/pc-remote.ts tests).
import {
  classifyExit,
  transportError,
  type ExecOpts,
  type ExecResult,
  type Transport,
} from './transport.ts';
import { decodeWslOutput } from './wsl.ts';

export type MockReply =
  | { kind?: 'ok'; code?: number; stdout?: string; stderr?: string; utf16?: boolean | 'bom' }
  | { kind: 'timeout' }
  | { kind: 'ssh255'; stderr?: string };

export type MockCall =
  | { op: 'exec'; argv: readonly string[]; opts: ExecOpts }
  | { op: 'put'; path: string; bytes: number }
  | { op: 'get'; path: string };

export class MockTransport implements Transport {
  readonly calls: MockCall[] = [];
  /** Remote directories made by put (like `mkdir -p` on the parent). */
  readonly dirs = new Set<string>();
  readonly files = new Map<string, Uint8Array>();
  private readonly queue: MockReply[];
  private readonly fallback: MockReply;
  constructor(replies: readonly MockReply[] = [], fallback: MockReply = { code: 0, stdout: '' }) {
    this.queue = [...replies];
    this.fallback = fallback;
  }

  private reply(): ExecResult {
    const r = this.queue.shift() ?? this.fallback;
    if (r.kind === 'timeout') throw transportError('TIMEOUT');
    if (r.kind === 'ssh255') {
      const bad = classifyExit(255, r.stderr ?? '');
      throw transportError(bad ?? 'UNREACHABLE');
    }
    const stdout = r.stdout ?? '';
    let bytes = Buffer.from(stdout, 'utf8');
    if (r.utf16) {
      const body = Buffer.from(stdout, 'utf16le');
      bytes = r.utf16 === 'bom' ? Buffer.concat([Buffer.from([0xff, 0xfe]), body]) : body;
    }
    return { code: r.code ?? 0, stdout: decodeWslOutput(bytes), stderr: r.stderr ?? '' };
  }

  exec(argv: readonly string[], opts: ExecOpts = {}): Promise<ExecResult> {
    this.calls.push({ op: 'exec', argv, opts });
    try {
      return Promise.resolve(this.reply());
    } catch (e) {
      return Promise.reject(e);
    }
  }

  put(path: string, data: Uint8Array): Promise<void> {
    this.calls.push({ op: 'put', path, bytes: data.length });
    const cut = path.lastIndexOf('/');
    if (cut > 0) {
      const parts = path.slice(0, cut).split('/');
      for (let i = 1; i <= parts.length; i++) this.dirs.add(parts.slice(0, i).join('/'));
    }
    this.files.set(path, Uint8Array.from(data));
    return Promise.resolve();
  }

  get(path: string): Promise<Uint8Array> {
    this.calls.push({ op: 'get', path });
    const f = this.files.get(path);
    return f ? Promise.resolve(f) : Promise.reject(new Error('no such file in mock store'));
  }
}
