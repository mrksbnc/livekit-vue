import { config } from '@vue/test-utils';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

import { stopScopes } from './scope.ts';

beforeAll(() => {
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
	};

	Object.defineProperty(window, 'matchMedia', {
		writable: true,
		value: vi.fn((query: string): MediaQueryList => {
			const mediaQueryList = {
				matches: false,
				media: query,
				onchange: null,
				addListener: vi.fn(),
				removeListener: vi.fn(),
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
				dispatchEvent: vi.fn(),
			} as unknown as MediaQueryList;

			return mediaQueryList;
		}),
	});
});

afterEach(() => {
	stopScopes();
	vi.restoreAllMocks();
});

afterAll(() => {
	vi.clearAllMocks();
});

config.global.stubs = {};
