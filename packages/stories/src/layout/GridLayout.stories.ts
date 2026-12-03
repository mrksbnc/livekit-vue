import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types';
import { withLayout, withRoom, withStage } from '#stories/support/decorators';
import { useCameraTracks } from '#stories/support/tracks';
import { GridLayout } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/GridLayout',
	component: GridLayout,
	decorators: [withStage, withLayout, withRoom],
	parameters: { layout: 'fullscreen' },
	argTypes: {
		tracks: {
			description: 'The tracks to show.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder[]' } },
		},
		layouts: {
			description: 'The layouts to choose from, instead of the default ones.',
			control: 'object',
			table: { type: { summary: 'GridLayoutDefinition[]' } },
		},
		maxTilesPerPage: {
			description:
				'The most tiles on a page. A small grid shows fewer. Without it, the default is 9, or the size of the largest layout when `layouts` is set.',
			control: { type: 'number', min: 1 },
			table: { defaultValue: { summary: '9' } },
		},
		page: {
			description: 'The page that the grid shows, from 1. Bind it with `v-model:page`.',
			control: { type: 'number', min: 1 },
		},
		manageSubscription: {
			description: 'Unsubscribes from the tracks of the other pages.',
			control: 'boolean',
		},
		size: { description: 'The size of the tiles.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: {
			description: 'Replaces the tile of each track, `ParticipantTile`. Gets `trackRef`.',
			control: false,
		},
		...eventArgTypes({ 'update:page': 'Emitted with the new page.' }),
	},
	args: { tracks: [], manageSubscription: false, 'onUpdate:page': fn() },
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => h(GridLayout, { ...args, tracks: tracks.value });
		},
	}),
} satisfies Meta<typeof GridLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The number of participants from the toolbar. */
export const Default: Story = {};

/** One participant. */
export const OneParticipant: Story = { globals: { participantCount: '1' } };

/** Two participants. */
export const TwoParticipants: Story = { globals: { participantCount: '2' } };

/** Three participants. */
export const ThreeParticipants: Story = { globals: { participantCount: '3' } };

/** Five participants. */
export const FiveParticipants: Story = { globals: { participantCount: '5' } };

/** Six participants. */
export const SixParticipants: Story = { globals: { participantCount: '6' } };

/** Seven participants. */
export const SevenParticipants: Story = { globals: { participantCount: '7' } };

/** Eight participants. */
export const EightParticipants: Story = { globals: { participantCount: '8' } };

/** Nine participants. */
export const NineParticipants: Story = { globals: { participantCount: '9' } };

/** More participants than one page shows. The buttons above the tiles go to the other pages. */
export const SeveralPages: Story = {
	globals: { participantCount: '37' },
	play: async ({ canvas, canvasElement, userEvent }) => {
		const next = await canvas.findByRole('button', { name: /^Next page/u });

		await userEvent.click(next);

		const previous = await canvas.findByRole('button', { name: /^Previous page/u });

		await userEvent.click(previous);
		await expect(previous).not.toBeInTheDocument();
		await expect(canvasElement.querySelectorAll('.lk-participant-tile').length).toBeLessThanOrEqual(
			9,
		);
	},
};

/** Four participants on a page. */
export const FourTilesPerPage: Story = {
	globals: { participantCount: '37' },
	args: { maxTilesPerPage: 4 },
};
