import { isTrackReference } from '@livekit/components-core';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withRoom } from '#stories/support/decorators.ts';
import { useFirstCameraTrack } from '#stories/support/tracks.ts';
import { VideoTrack } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/VideoTrack',
	component: VideoTrack,
	decorators: [withRoom],
	argTypes: {
		trackRef: {
			description:
				'The track to play. Without it, the component reads the track reference context.',
			control: false,
			table: { type: { summary: 'TrackReference' } },
		},
		manageSubscription: {
			description:
				'Subscribes to a remote track while the element is in view, and unsubscribes 3 seconds after it leaves.',
			control: 'boolean',
		},
		...eventArgTypes({
			trackClick: 'Emitted with the `participant` and the `track` when you click the video.',
			subscriptionStatusChanged:
				'Emitted on mount and after each change, with `true` while the track is subscribed.',
		}),
	},
	args: {
		manageSubscription: false,
		onTrackClick: fn(),
		onSubscriptionStatusChanged: fn(),
	},
	render: (args) => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				isTrackReference(trackRef.value)
					? h(VideoTrack, {
							...args,
							trackRef: trackRef.value,
							style: { width: 'min(480px, 90vw)' },
						})
					: null;
		},
	}),
} satisfies Meta<typeof VideoTrack>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The camera of the local participant. */
export const Default: Story = {
	play: async ({ args, canvasElement, userEvent }) => {
		const video = await waitFor(() => {
			const element = canvasElement.querySelector('video');

			if (element === null) {
				throw new Error('The video is not there yet.');
			}

			return element;
		});

		await userEvent.click(video);
		await expect(args.onTrackClick).toHaveBeenCalledOnce();
	},
};
