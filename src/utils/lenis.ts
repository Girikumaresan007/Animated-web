import type Lenis from 'lenis';

declare global {
  interface Window {
    __lenis?: Lenis;
  }
}

export function getLenis(): Lenis | undefined {
  return typeof window !== 'undefined' ? window.__lenis : undefined;
}
