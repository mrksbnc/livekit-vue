import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ConnectionQuality, Participant, ParticipantEvent } from 'livekit-client';
import { h, onMounted } from 'vue';

import { MOCK_PARTICIPANT } from '#stories/support/decorators.ts';
import { ConnectionQualityIndicator } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/ConnectionQualityIndicator',
	component: ConnectionQualityIndicator,
	argTypes: {
		participant: {
			description:
				'The participant to show. Without it, the component reads the participant context.',
			control: false,
			table: { type: { summary: 'Participant' } },
		},
		size: { description: 'The size of the icon.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Replaces the icon. Gets `quality`.', control: false },
	},
} satisfies Meta<typeof ConnectionQualityIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

function renderQuality(quality: ConnectionQuality): Story['render'] {
	return (args) => ({
		setup() {
			const participant = new Participant(
				MOCK_PARTICIPANT.sid,
				MOCK_PARTICIPANT.identity,
				MOCK_PARTICIPANT.name,
			);

			onMounted(() => {
				participant.emit(ParticipantEvent.ConnectionQualityChanged, quality);
			});

			return () => h(ConnectionQualityIndicator, { ...args, participant });
		},
	});
}

/** An excellent connection. */
export const Excellent: Story = {
	render: renderQuality(ConnectionQuality.Excellent),
};

/** A good connection. */
export const Good: Story = {
	render: renderQuality(ConnectionQuality.Good),
};

/** A poor connection. */
export const Poor: Story = {
	render: renderQuality(ConnectionQuality.Poor),
};

/** A connection that the server has not measured. */
export const Unknown: Story = {
	render: renderQuality(ConnectionQuality.Unknown),
};
