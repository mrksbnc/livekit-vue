import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withLayout, withRoom, withStage } from '#stories/support/decorators.ts';
import { useCameraTracks } from '#stories/support/tracks.ts';
import { CarouselLayout } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/CarouselLayout',
	component: CarouselLayout,
	decorators: [withStage, withLayout, withRoom],
	parameters: { layout: 'fullscreen' },
	argTypes: {
		tracks: {
			description: 'The tracks to show.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder[]' } },
		},
		orientation: {
			description: 'The direction of the list. Without it, the size of the element decides.',
			control: 'inline-radio',
			options: ['horizontal', 'vertical'],
		},
		customSortFunction: {
			description:
				'Orders the tracks. Tracks that come first show in view. Without it, the order is the one of `sortTrackReferences`.',
			control: false,
			table: { type: { summary: '(tracks) => TrackReferenceOrPlaceholder[]' } },
		},
		manageSubscription: {
			description: 'Unsubscribes from a track while its tile is out of view.',
			control: 'boolean',
		},
		size: { description: 'The size of the tiles.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces the tile of each track, `ParticipantTile`. Gets `trackRef`.',
			control: false,
		},
	},
	args: { tracks: [], orientation: 'horizontal', manageSubscription: false },
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => h(CarouselLayout, { ...args, tracks: tracks.value });
		},
	}),
} satisfies Meta<typeof CarouselLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/** A row of tiles. */
export const Horizontal: Story = {};

/** A column of tiles. */
export const Vertical: Story = {
	args: { orientation: 'vertical' },
};
