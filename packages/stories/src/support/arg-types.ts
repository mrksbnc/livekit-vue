import type { ArgTypes } from '@storybook/vue3-vite';

/**
 * Describes the events of a component. Docgen lists each event by its name, with its payload, but
 * the `Meta` type of a story accepts only the `on*` listener props, so the descriptions merge in
 * through this spread.
 */
export function eventArgTypes(events: Record<string, string>): ArgTypes {
	return Object.fromEntries(
		Object.entries(events).map(([name, description]) => [
			name,
			{ description, table: { category: 'events' } },
		]),
	);
}
