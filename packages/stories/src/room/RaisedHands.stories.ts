import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, waitFor, within } from 'storybook/test';

import { withRoom } from '#stories/support/decorators.ts';
import { RaisedHands } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/RaisedHands',
	component: RaisedHands,
	decorators: [withRoom],
	parameters: { raisedHands: [1, 0, 2] },
	argTypes: {
		room: {
			description:
				'The room to show. Without it, the component reads the room context. Read on mount.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		label: {
			description: 'The name of the button for a screen reader, and the heading of the list.',
			control: 'text',
		},
		youLabel: { description: 'The name of the local participant.', control: 'text' },
		raisedLabel: {
			description: 'The text after the name of someone who raises a hand, for a screen reader.',
			control: 'text',
		},
		size: { description: 'The size of the text.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
	},
	args: {
		label: 'Raised hands',
		youLabel: 'You',
		raisedLabel: 'raised a hand',
		unstyled: false,
	},
} satisfies Meta<typeof RaisedHands>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The participant whose hand is up longest, and the number of the others. */
export const Default: Story = {
	play: async ({ canvas }) => {
		const button = await canvas.findByRole('button', { name: /^Raised hands/u });

		await expect(button).toHaveTextContent('+2');
		await expect(button).toHaveAttribute('aria-expanded', 'false');
	},
};

/** The button opens the queue, in the order of the hands. */
export const Queue: Story = {
	decorators: [() => ({ template: '<div style="min-block-size: 12rem"><story /></div>' })],
	play: async ({ canvas, userEvent }) => {
		const button = await canvas.findByRole('button', { name: /^Raised hands/u });

		await userEvent.click(button);

		const queue = await canvas.findByRole('group', { name: 'Raised hands' });
		const [first] = within(queue).getAllByRole('listitem');

		await expect(within(queue).getAllByRole('listitem')).toHaveLength(3);
		await expect(button).toHaveTextContent(first?.textContent.trim() ?? '');

		// Escape closes the queue, and the focus returns to the button.
		await userEvent.keyboard('{Escape}');
		await waitFor(() => expect(queue).not.toBeVisible());
		await expect(button).toHaveFocus();
		await userEvent.click(button);
	},
};

/** A narrow conference or window shows the number of hands instead of a name. */
export const Narrow: Story = {
	decorators: [
		() => ({
			template:
				'<div style="inline-size: 20rem; container: lk-conference / inline-size"><story /></div>',
		}),
	],
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole('button', { name: 'Raised hands 3' })).toBeVisible();
	},
};

/** Without a raised hand, the component shows nothing. */
export const Empty: Story = {
	parameters: { raisedHands: [] },
	play: async ({ canvas }) => {
		await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
	},
};
