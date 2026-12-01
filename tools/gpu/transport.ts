// Transport contract for the GPU PC plus exit classification.
// Exit codes 255 (ssh gave up) and 94 (unreachable) ported from tamingTheElements@2ff2ca5e7
// (EXIT and ping in tools/ci/pc-remote.ts).
export const EXIT_SSH = 255;
export const EXIT_UNREACHABLE = 94;

export interface ExecOpts {
  readonly timeoutMs?: number;
  readonly stdin?: string;
}
export interface ExecResult {
  readonly code: number;
  readonly stdout: string;
  readonly stderr: string;
}
export interface Transport {
  /** Run argv in the WSL distro. Resolves with the remote exit code; throws TransportError for ssh-level failure. */
  exec(argv: readonly string[], opts?: ExecOpts): Promise<ExecResult>;
  put(remotePath: string, data: Uint8Array): Promise<void>;
  get(remotePath: string): Promise<Uint8Array>;
}

export type TransportErrorCode = 'UNREACHABLE' | 'AUTH' | 'TIMEOUT';
export class TransportError extends Error {
  readonly code: TransportErrorCode;
  constructor(code: TransportErrorCode, message: string) {
    super(message);
    this.name = 'TransportError';
    this.code = code;
  }
}

/** Classify an ssh result. 255 is AUTH when stderr says so, else UNREACHABLE. Returns undefined when ssh itself worked. */
export function classifyExit(
  code: number,
  stderr: string,
  timedOut = false,
): TransportErrorCode | undefined {
  if (timedOut) return 'TIMEOUT';
  if (code !== EXIT_SSH) return undefined;
  return /permission denied|authentication failed|no more authentication methods|too many authentication failures/i.test(
    stderr,
  )
    ? 'AUTH'
    : 'UNREACHABLE';
}

export function transportError(code: TransportErrorCode): TransportError {
  const text = {
    UNREACHABLE: 'the GPU PC is unreachable',
    AUTH: 'ssh authentication failed',
    TIMEOUT: 'the GPU command timed out',
  }[code];
  return new TransportError(code, text);
}

/** Cheap reachability check; false means exit 94. */
export async function ping(t: Transport): Promise<boolean> {
  try {
    return (await t.exec(['true'], { timeoutMs: 20_000 })).code === 0;
  } catch (e) {
    if (e instanceof TransportError) return false;
    throw e;
  }
}
