import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { ConnectionQuality, Participant, ParticipantEvent } from 'livekit-client';
import { h, onMounted } from 'vue';

import { MOCK_PARTICIPANT } from '#stories/support/decorators';
import { ConnectionQualityIndicator } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/ConnectionQualityIndicator',
	component: ConnectionQualityIndicator,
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

export const Excellent: Story = {
	render: renderQuality(ConnectionQuality.Excellent),
};

export const Good: Story = {
	render: renderQuality(ConnectionQuality.Good),
};

export const Poor: Story = {
	render: renderQuality(ConnectionQuality.Poor),
};

export const Unknown: Story = {
	render: renderQuality(ConnectionQuality.Unknown),
};
