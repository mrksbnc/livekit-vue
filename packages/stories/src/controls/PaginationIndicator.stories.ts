import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { PaginationIndicator } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/PaginationIndicator',
	component: PaginationIndicator,
	// The indicator takes its position from the closest positioned ancestor.
	decorators: [
		(story) => () =>
			h('div', { style: { position: 'relative', width: '240px', height: '64px' } }, [h(story())]),
	],
	argTypes: {
		totalPageCount: { description: 'The number of pages.', control: { type: 'number', min: 1 } },
		currentPage: {
			description: 'The current page. The first page is `1`.',
			control: { type: 'number', min: 1 },
		},
		size: { description: 'The size of the indicator.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
	},
	args: { totalPageCount: 5, currentPage: 2 },
} satisfies Meta<typeof PaginationIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The second of five pages. */
export const Default: Story = {};
