import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, waitFor } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { CallDuration } from '@mrksbnc/livekit-vue';

const HOUR = 3_600_000;

const meta = {
	title: 'Room/CallDuration',
	component: CallDuration,
	decorators: [withRoom],
	argTypes: {
		room: {
			description: 'The room to time. Without it, the component reads the room context.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		startedAt: {
			description:
				'When the call started, as a date or in milliseconds. Without it, the duration counts from the time you joined.',
			control: 'date',
			table: { type: { summary: 'Date | number' } },
		},
		label: {
			description: 'The name of the timer, for a screen reader and the tooltip.',
			control: 'text',
		},
		size: { description: 'The size of the text.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces the text. Gets `seconds` and `text`.',
			control: false,
		},
	},
	args: { label: 'Call duration', unstyled: false },
} satisfies Meta<typeof CallDuration>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The time since you joined. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await waitFor(() => expect(canvas.getByRole('timer')).toHaveTextContent('00:00:01'), {
			timeout: 5000,
		});
	},
};

/** The time since `startedAt`, one hour before the story loads. */
export const StartedAt: Story = {
	args: { startedAt: Date.now() - HOUR },
};

/** The minutes only, through the default slot. */
export const CustomText: Story = {
	args: { startedAt: Date.now() - HOUR },
	render: (args) => ({
		setup() {
			return () =>
				h(CallDuration, args, {
					default: ({ seconds }: { seconds: number }) => `${Math.floor(seconds / 60)} min`,
				});
		},
	}),
};
