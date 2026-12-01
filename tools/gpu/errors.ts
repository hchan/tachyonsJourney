// Typed errors for the GPU tools. Messages name a config key, never a value.
export type GpuErrorCode = 'NOT_SET_UP' | 'UNSAFE_CONFIG' | 'BAD_CONFIG';

export const EXIT_CODES: Readonly<Record<GpuErrorCode, number>> = {
  NOT_SET_UP: 97,
  UNSAFE_CONFIG: 98,
  BAD_CONFIG: 99,
};

export class GpuError extends Error {
  readonly code: GpuErrorCode;
  readonly exitCode: number;
  constructor(code: GpuErrorCode, message: string) {
    super(message);
    this.name = 'GpuError';
    this.code = code;
    this.exitCode = EXIT_CODES[code];
  }
}
