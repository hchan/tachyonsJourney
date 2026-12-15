/** Registry key holding the combined setting-plus-OS reduced-motion value (set by shell.ts). */
export const REDUCED_MOTION_REGISTRY_KEY = 'reducedMotion';

interface RegistryLike {
  get(key: string): unknown;
}

/** The OS `prefers-reduced-motion` setting; false where matchMedia is missing. */
export function osPrefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Registry value when it is a boolean, otherwise the OS setting (one fallback). */
export function readReducedMotion(registry: RegistryLike): boolean {
  const fromRegistry = registry.get(REDUCED_MOTION_REGISTRY_KEY);
  if (typeof fromRegistry === 'boolean') return fromRegistry;
  return osPrefersReducedMotion();
}
