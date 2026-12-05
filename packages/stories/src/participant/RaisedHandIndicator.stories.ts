import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant } from 'livekit-client';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { MOCK_PARTICIPANT } from '#stories/support/decorators.ts';
import { setRaisedHand } from '#stories/support/raised-hands.ts';
import { RaisedHandIndicator } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/RaisedHandIndicator',
	component: RaisedHandIndicator,
	argTypes: {
		participant: {
			description:
				'The participant to watch. Without it, the component reads the participant context.',
			control: false,
			table: { type: { summary: 'Participant' } },
		},
		label: { description: 'The name of the indicator.', control: 'text' },
		size: { description: 'The size of the icon.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Replaces the icon.', control: false },
	},
	args: { unstyled: false },
} satisfies Meta<typeof RaisedHandIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

function renderHand(isRaised: boolean): Story['render'] {
	return (args) => ({
		setup() {
			const participant = new Participant(
				MOCK_PARTICIPANT.sid,
				MOCK_PARTICIPANT.identity,
				MOCK_PARTICIPANT.name,
			);

			setRaisedHand(participant, isRaised);

			return () => h(RaisedHandIndicator, { ...args, participant });
		},
	});
}

/** The hand of the participant is up. */
export const Default: Story = {
	render: renderHand(true),
	play: async ({ canvas }) => {
		await expect(canvas.getByRole('img', { name: 'Raised hand' })).toBeVisible();
	},
};

/** With a lowered hand, the indicator does not render. */
export const Lowered: Story = {
	render: renderHand(false),
	play: async ({ canvas }) => {
		await expect(canvas.queryByRole('img')).not.toBeInTheDocument();
	},
};
