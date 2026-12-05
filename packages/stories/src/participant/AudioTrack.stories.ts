import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { useRemoteMicrophone } from '#stories/support/tracks.ts';
import { AudioTrack } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/AudioTrack',
	component: AudioTrack,
	decorators: [withRoom],
	argTypes: {
		trackRef: {
			description:
				'The track to play. Without it, the component reads the track reference context.',
			control: false,
			table: { type: { summary: 'TrackReference' } },
		},
		volume: {
			description: 'The volume of a remote track, from `0` to `1`.',
			control: { type: 'range', min: 0, max: 1, step: 0.1 },
		},
		muted: {
			description: 'Stops a remote track. The server then sends no audio for it.',
			control: 'boolean',
		},
		...eventArgTypes({
			subscriptionStatusChanged:
				'Emitted on mount and after each change, with `true` while the track is subscribed.',
		}),
	},
	args: { onSubscriptionStatusChanged: fn() },
	// The component has no visible output, so the story shows the controls of the browser.
	render: (args) => ({
		setup() {
			const trackRef = useRemoteMicrophone();

			return () =>
				trackRef.value === undefined
					? null
					: h(AudioTrack, {
							...args,
							trackRef: trackRef.value,
							controls: true,
							style: { maxWidth: '90vw' },
							'aria-label': 'Microphone',
						});
		},
	}),
} satisfies Meta<typeof AudioTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The microphone of a remote participant. The track has no sound. */
export const Default: Story = {
	play: async ({ args }) => {
		await waitFor(async () => {
			await expect(args.onSubscriptionStatusChanged).toHaveBeenLastCalledWith(true);
		});
	},
};

/** The track plays at half the volume. */
export const HalfVolume: Story = {
	args: { volume: 0.5 },
	play: async ({ canvas }) => {
		await waitFor(async () => {
			await expect(canvas.getByLabelText('Microphone')).toHaveProperty('volume', 0.5);
		});
	},
};
