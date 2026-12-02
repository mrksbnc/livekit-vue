import { config } from '@vue/test-utils';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

beforeAll(() => {
  // jsdom has neither observer. Classes, because vueuse constructs them with `new`.
  globalThis.IntersectionObserver = class {
    disconnect = vi.fn();
    observe = vi.fn();
    takeRecords = vi.fn(() => []);
    unobserve = vi.fn();
  } as unknown as typeof IntersectionObserver;

  globalThis.ResizeObserver = class {
    disconnect = vi.fn();
    observe = vi.fn();
    unobserve = vi.fn();
  } as unknown as typeof ResizeObserver;

  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterAll(() => {
  vi.clearAllMocks();
});

config.global.stubs = {};
