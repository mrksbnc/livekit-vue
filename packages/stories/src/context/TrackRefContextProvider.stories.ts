import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { useFirstCameraTrack } from '#stories/support/tracks.ts';
import { ParticipantTile, TrackRefContextProvider } from '@mrksbnc/livekit-vue';

const meta: Meta = {
	title: 'Context/TrackRefContextProvider',
	component: TrackRefContextProvider,
	decorators: [withLayout, withRoom],
	argTypes: {
		trackRef: {
			description: 'The track to provide.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		default: { description: 'The content.', control: false },
	},
	render: () => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined
					? null
					: h('div', { style: { width: 'min(320px, 90vw)' } }, [
							h(TrackRefContextProvider, { trackRef: trackRef.value }, () => h(ParticipantTile)),
						]);
		},
	}),
};

export default meta;

type Story = StoryObj;

/** `ParticipantTile` reads the track from the context. */
export const Default: Story = {
	play: async ({ canvas }) => {
		await expect(await canvas.findByText('local-name')).toBeVisible();
	},
};
