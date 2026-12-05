import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Room } from 'livekit-client';
import { expect, fn, waitFor } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { RaiseHandToggle, RoomContextProvider } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/RaiseHandToggle',
	component: RaiseHandToggle,
	decorators: [withRoom],
	argTypes: {
		lowerAfterSpeaking: {
			description:
				'Lowers the hand after you speak for this long, in milliseconds. `0` keeps it up.',
			control: { type: 'number', min: 0, step: 1000 },
			table: { defaultValue: { summary: '4000' } },
		},
		showIcon: { description: 'Shows the icon.', control: 'boolean' },
		raiseLabel: {
			description: 'The name of the button while the hand is lowered and the slot is empty.',
			control: 'text',
		},
		lowerLabel: {
			description: 'The name of the button while the hand is up and the slot is empty.',
			control: 'text',
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'The label. Gets `isRaised`.', control: false },
		...eventArgTypes({
			error:
				'Emitted with the error when the server does not accept the change or does not answer.',
		}),
	},
	args: { showIcon: true, unstyled: false, onError: fn() },
} satisfies Meta<typeof RaiseHandToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The hand is lowered. */
export const Default: Story = {};

/** A click raises the hand, and the name of the button becomes `Lower hand`. */
export const Raised: Story = {
	play: async ({ args, canvas, userEvent }) => {
		const button = await canvas.findByRole('button', { name: 'Raise hand' });

		await waitFor(() => expect(button).toBeEnabled());
		await userEvent.click(button);
		await expect(await canvas.findByRole('button', { name: 'Lower hand' })).toHaveFocus();
		await waitFor(() => expect(button).toHaveAttribute('aria-busy', 'false'));
		await expect(args.onError).not.toHaveBeenCalled();
	},
};

/** A label next to the icon. */
export const WithLabel: Story = {
	render: (args) => ({
		setup() {
			return () =>
				h(RaiseHandToggle, args, {
					default: ({ isRaised }: { isRaised: boolean }) =>
						isRaised ? 'Lower hand' : 'Raise hand',
				});
		},
	}),
};

/** Without the permission to change your attributes, the button is disabled. */
export const WithoutPermission: Story = {
	decorators: [
		(story) => ({
			setup() {
				const room = new Room();

				return () => h(RoomContextProvider, { room }, { default: () => h(story()) });
			},
		}),
	],
	play: async ({ canvas }) => {
		await expect(canvas.getByRole('button', { name: 'Raise hand' })).toBeDisabled();
	},
};
