import { inject, pageview } from '@vercel/analytics';
import { injectSpeedInsights } from '@vercel/speed-insights';

import { PAGE, type Page } from './router.ts';

interface PageView {
	/** The page with its section as a placeholder, which groups the sections of a page. */
	readonly route: string;
	readonly path: string;
}

function pageView(page: Page, section?: string): PageView {
	if (page === PAGE.home) {
		return { route: '/', path: '/' };
	}

	if (section === undefined) {
		return { route: `/${page}`, path: `/${page}` };
	}

	return { route: `/${page}/[section]`, path: `/${page}/${section}` };
}

/**
 * Loads Vercel Web Analytics and Speed Insights in a production build. The site routes by the
 * hash, which the analytics script does not follow, so `trackPage` reports each page instead.
 */
export function startAnalytics(): void {
	if (!import.meta.env.PROD) {
		return;
	}

	inject({ disableAutoTrack: true });
	injectSpeedInsights();
}

export function trackPage(page: Page, section?: string): void {
	if (!import.meta.env.PROD) {
		return;
	}

	pageview(pageView(page, section));
}
