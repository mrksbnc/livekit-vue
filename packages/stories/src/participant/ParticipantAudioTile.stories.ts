import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Track } from 'livekit-client';
import { expect, fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { ParticipantAudioTile, useTracks } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/ParticipantAudioTile',
	component: ParticipantAudioTile,
	decorators: [withRoom],
	argTypes: {
		trackRef: {
			description:
				'The track to show. Without it, the component reads the track reference context.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		disableSpeakingIndicator: {
			description: 'Hides the outline around the tile while the participant speaks.',
			control: 'boolean',
		},
		size: { description: 'The size of the tile.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Replaces the content of the tile. Gets `trackRef`.', control: false },
		...eventArgTypes({
			participantClick: 'Emitted with the `participant` and the `track` when you click the tile.',
		}),
	},
	args: { disableSpeakingIndicator: false, onParticipantClick: fn() },
	render: (args) => ({
		setup() {
			const { trackReferences } = useTracks([Track.Source.Microphone], { onlySubscribed: false });

			return () => {
				const trackRef = trackReferences.value[0];

				return trackRef === undefined
					? null
					: h('div', { style: { width: 'min(320px, 90vw)' } }, [
							h(ParticipantAudioTile, { ...args, trackRef }),
						]);
			};
		},
	}),
} satisfies Meta<typeof ParticipantAudioTile>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The microphone of the local participant. It is silent. */
export const Default: Story = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(await canvas.findByText('local-name'));
		await expect(args.onParticipantClick).toHaveBeenCalledOnce();
	},
};
