import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant, Track } from 'livekit-client';

import { MOCK_PARTICIPANT } from '#stories/support/decorators';
import { TrackMutedIndicator } from '@mrksbnc/livekit-vue';

const participant = new Participant(
	MOCK_PARTICIPANT.sid,
	MOCK_PARTICIPANT.identity,
	MOCK_PARTICIPANT.name,
);

const meta = {
	title: 'Participant/TrackMutedIndicator',
	component: TrackMutedIndicator,
	argTypes: {
		show: { control: 'inline-radio', options: ['always', 'muted', 'unmuted'] },
	},
	args: {
		trackRef: { participant, source: Track.Source.Microphone },
		show: 'always',
	},
} satisfies Meta<typeof TrackMutedIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Microphone: Story = {};

export const Camera: Story = {
	args: { trackRef: { participant, source: Track.Source.Camera } },
};
