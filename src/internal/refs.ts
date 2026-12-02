/**
 * Reports whether code runs in a browser. The observable bridge returns its initial value during
 * server-side rendering, because the SDK needs browser APIs.
 *
 * @internal
 */
export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}
