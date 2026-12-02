import { useEventListener } from '@vueuse/core';
import { computed, shallowRef, type ComputedRef } from 'vue';

export const PAGE = {
	home: 'home',
	gettingStarted: 'getting-started',
	cssVariables: 'css-variables',
	playground: 'playground',
} as const;

export type Page = (typeof PAGE)[keyof typeof PAGE];

export interface SiteRoute {
	readonly page: ComputedRef<Page>;
	readonly section: ComputedRef<string | undefined>;
}

const PAGES: readonly Page[] = Object.values(PAGE);

function isPage(value: string): value is Page {
	return PAGES.some((page) => page === value);
}

export function href(page: Page, section?: string): string {
	if (page === PAGE.home) {
		return '#/';
	}

	return section === undefined ? `#/${page}` : `#/${page}/${section}`;
}

export function useSiteRoute(): SiteRoute {
	const hash = shallowRef<string>(window.location.hash);

	useEventListener(window, 'hashchange', () => {
		hash.value = window.location.hash;
	});

	const segments = computed<string[]>(() => {
		return hash.value.replace(/^#\/?/u, '').split('/');
	});

	const page = computed<Page>(() => {
		const first = segments.value[0] ?? '';

		return isPage(first) ? first : PAGE.home;
	});

	const section = computed<string | undefined>(() => {
		const second = segments.value[1] ?? '';

		return second === '' ? undefined : second;
	});

	const route: SiteRoute = { page, section };

	return route;
}
