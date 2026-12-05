import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Participant, Track } from 'livekit-client';
import { markRaw } from 'vue';

import { MOCK_PARTICIPANT } from '#stories/support/decorators.ts';
import { TrackMutedIndicator } from '@mrksbnc/livekit-vue';

// Storybook makes the args reactive. A reactive participant triggers the effects that listen to it.
const participant = markRaw(
	new Participant(MOCK_PARTICIPANT.sid, MOCK_PARTICIPANT.identity, MOCK_PARTICIPANT.name),
);

const meta = {
	title: 'Participant/TrackMutedIndicator',
	component: TrackMutedIndicator,
	argTypes: {
		trackRef: {
			description: 'The track to watch. Read on mount.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		show: {
			description: 'When the indicator shows.',
			control: 'inline-radio',
			options: ['always', 'muted', 'unmuted'],
		},
		size: { description: 'The size of the icon.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Replaces the icon. Gets `isMuted`.', control: false },
	},
	args: {
		trackRef: { participant, source: Track.Source.Microphone },
		show: 'always',
	},
} satisfies Meta<typeof TrackMutedIndicator>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A muted microphone. */
export const Microphone: Story = {};

/** A camera that is off. */
export const Camera: Story = {
	args: { trackRef: { participant, source: Track.Source.Camera } },
};
