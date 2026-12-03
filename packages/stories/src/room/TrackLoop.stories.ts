import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, waitFor } from 'storybook/test';
import { h } from 'vue';

import { withLayout, withRoom } from '#stories/support/decorators';
import { useCameraTracks } from '#stories/support/tracks';
import { ParticipantTile, TrackLoop } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Room/TrackLoop',
	component: TrackLoop,
	decorators: [withLayout, withRoom],
	argTypes: {
		tracks: {
			description: 'The tracks to render.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder[]' } },
		},
		default: { description: 'The content for each track. Gets `trackRef`.', control: false },
	},
	args: { tracks: [] },
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () =>
				h(
					'div',
					{
						style: {
							display: 'grid',
							gridTemplateColumns: 'repeat(2, 20rem)',
							gridAutoRows: '11.25rem',
							gap: '0.5rem',
						},
					},
					[h(TrackLoop, { ...args, tracks: tracks.value }, { default: () => h(ParticipantTile) })],
				);
		},
	}),
} satisfies Meta<typeof TrackLoop>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A tile for the camera of each participant. */
export const Default: Story = {
	play: async ({ canvasElement }) => {
		await waitFor(async () => {
			await expect(canvasElement.querySelectorAll('.lk-participant-tile')).toHaveLength(4);
		});
	},
};
