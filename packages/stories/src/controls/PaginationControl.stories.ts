import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';
import { h, ref } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { PaginationControl } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/PaginationControl',
	component: PaginationControl,
	// The control takes its position from the closest positioned ancestor.
	decorators: [
		(story) => () =>
			h('div', { style: { position: 'relative', width: 'min(560px, 90vw)', height: '80px' } }, [
				h(story()),
			]),
	],
	argTypes: {
		totalPageCount: { description: 'The number of pages.', control: { type: 'number', min: 1 } },
		currentPage: {
			description: 'The current page. The first page is `1`.',
			control: { type: 'number', min: 1 },
		},
		prevCount: {
			description: 'The number of items on the pages before the current one.',
			control: 'number',
		},
		nextCount: {
			description: 'The number of items on the pages after the current one.',
			control: 'number',
		},
		label: { description: 'The label of both buttons.', control: 'text' },
		pagesContainer: {
			description: 'Deprecated. The prop has no effect.',
			control: false,
			table: { type: { summary: 'HTMLElement | null' } },
		},
		size: { description: 'The size of the buttons.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		...eventArgTypes({
			next: 'Emitted when you click the button for the next page.',
			prev: 'Emitted when you click the button for the previous page.',
		}),
	},
	args: {
		totalPageCount: 3,
		currentPage: 2,
		prevCount: 9,
		nextCount: 4,
		onNext: fn(),
		onPrev: fn(),
	},
} satisfies Meta<typeof PaginationControl>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A page between two others has both buttons. */
export const Default: Story = {};

/** The first page has no button for the previous page. */
export const FirstPage: Story = {
	args: { currentPage: 1, prevCount: 0, nextCount: 13 },
	play: async ({ args, canvas, userEvent }) => {
		await expect(canvas.queryByRole('button', { name: /Previous page/u })).toBeNull();
		await userEvent.click(canvas.getByRole('button', { name: /Next page/u }));
		await expect(args.onNext).toHaveBeenCalledOnce();
	},
};

/** The last page has no button for the next page. */
export const LastPage: Story = {
	args: { currentPage: 3, prevCount: 18, nextCount: 0 },
	play: async ({ args, canvas, userEvent }) => {
		await expect(canvas.queryByRole('button', { name: /Next page/u })).toBeNull();
		await userEvent.click(canvas.getByRole('button', { name: /Previous page/u }));
		await expect(args.onPrev).toHaveBeenCalledOnce();
	},
};

/** When a button disappears, the focus moves to the other one. */
export const Interactive: Story = {
	args: { totalPageCount: 2, currentPage: 1, prevCount: 9, nextCount: 4 },
	render: (args) => ({
		setup() {
			const page = ref(1);

			return () =>
				h(PaginationControl, {
					...args,
					currentPage: page.value,
					onNext: () => {
						page.value += 1;
					},
					onPrev: () => {
						page.value -= 1;
					},
				});
		},
	}),
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(canvas.getByRole('button', { name: /Next page/u }));
		await expect(await canvas.findByRole('button', { name: /Previous page/u })).toHaveFocus();
	},
};
