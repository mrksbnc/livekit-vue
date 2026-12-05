import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import { ParticipantCount } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ParticipantCount',
	component: ParticipantCount,
	decorators: [withRoom],
	argTypes: {
		room: {
			description:
				'The room to count. Without it, the component reads the room context. Read on mount.',
			control: false,
			table: { type: { summary: 'Room' } },
		},
		singularLabel: {
			description: 'The word after a count of one, for a screen reader and the tooltip.',
			control: 'text',
		},
		pluralLabel: { description: 'The word after any other count.', control: 'text' },
		size: { description: 'The size of the text.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes and the icon.', control: 'boolean' },
		default: { description: 'Replaces the icon and the count. Gets `count`.', control: false },
	},
	args: { singularLabel: 'participant', pluralLabel: 'participants', unstyled: false },
} satisfies Meta<typeof ParticipantCount>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The number of participants, the local participant included. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByTitle('4 participants')).toBeVisible();
	},
};

/** The words for another app. */
export const Labels: Story = {
	args: { singularLabel: 'guest', pluralLabel: 'guests' },
	play: async ({ canvas }) => {
		await expect(await canvas.findByTitle('4 guests')).toBeVisible();
	},
};

/** The default slot replaces the icon and the count. */
export const CustomContent: Story = {
	render: (args) => ({
		setup() {
			return () =>
				h(ParticipantCount, args, {
					default: ({ count }: { count: number }) => `${count} in the call`,
				});
		},
	}),
};
