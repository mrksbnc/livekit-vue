import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators.ts';
import {
	ConnectionQualityIndicator,
	ParticipantLoop,
	ParticipantName,
	useParticipants,
} from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/ParticipantLoop',
	component: ParticipantLoop,
	decorators: [withRoom],
	argTypes: {
		participants: {
			description: 'The participants to render.',
			control: false,
			table: { type: { summary: 'Participant[]' } },
		},
		default: {
			description: 'The content for each participant. Gets `participant`.',
			control: false,
		},
	},
	args: { participants: [] },
	render: (args) => ({
		setup() {
			const { participants } = useParticipants();

			return () =>
				h('div', { style: { display: 'grid', gap: '0.5rem' } }, [
					h(
						ParticipantLoop,
						{ ...args, participants: participants.value },
						{
							default: () =>
								h('div', { style: { display: 'flex', gap: '0.5rem', alignItems: 'center' } }, [
									h(ConnectionQualityIndicator),
									h(ParticipantName),
								]),
						},
					),
				]);
		},
	}),
} satisfies Meta<typeof ParticipantLoop>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The name and the connection quality of each participant. */
export const Default: Story = {
	play: async ({ canvas, canvasElement }) => {
		await expect(await canvas.findByText('local-name')).toBeVisible();
		await expect(canvasElement.querySelectorAll('.lk-participant-name')).toHaveLength(4);
	},
};
