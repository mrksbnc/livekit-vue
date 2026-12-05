import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLayout, withRoom, withStage } from '#stories/support/decorators.ts';
import { useCameraTracks } from '#stories/support/tracks.ts';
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
			description:
				'The layouts to choose from. Without them, the grid picks the columns and the rows by the shape of the tiles.',
			control: 'object',
			table: { type: { summary: 'GridLayoutDefinition[]' } },
		},
		maxTilesPerPage: {
			description:
				'The most tiles on a page. A page shows fewer when they would be flat or tiny. Without it, the default is 9, or the size of the largest layout when `layouts` is set.',
			control: { type: 'number', min: 1 },
			table: { defaultValue: { summary: '9' } },
		},
		page: {
			description: 'The page that the grid shows, from 1. Bind it with `v-model:page`.',
			control: { type: 'number', min: 1 },
		},
		customSortFunction: {
			description:
				'Orders the tracks. Tracks that come first show on the first page. Without it, the order is the one of `sortTrackReferences`.',
			control: false,
			table: { type: { summary: '(tracks) => TrackReferenceOrPlaceholder[]' } },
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

/** The grid without its padding, where the tiles go. */
function gridArea(grid: HTMLElement): DOMRect {
	const { left, top } = grid.getBoundingClientRect();
	const { paddingLeft, paddingTop, paddingRight, paddingBottom } = getComputedStyle(grid);

	return new DOMRect(
		left + Number.parseFloat(paddingLeft),
		top + Number.parseFloat(paddingTop),
		grid.clientWidth - Number.parseFloat(paddingLeft) - Number.parseFloat(paddingRight),
		grid.clientHeight - Number.parseFloat(paddingTop) - Number.parseFloat(paddingBottom),
	);
}

async function expectFilledGrid(canvasElement: HTMLElement, count: number): Promise<void> {
	await waitFor(async () => {
		const tiles = [...canvasElement.querySelectorAll('.lk-participant-tile')].map((tile) =>
			tile.getBoundingClientRect(),
		);
		const [grid] = canvasElement.getElementsByClassName('lk-grid-layout');

		if (!(grid instanceof HTMLElement)) {
			throw new TypeError('The story has no grid.');
		}

		const area = gridArea(grid);

		await expect(tiles).toHaveLength(count);
		await expect(Math.min(...tiles.map(({ left }) => left))).toBeCloseTo(area.left, 0);
		await expect(Math.max(...tiles.map(({ right }) => right))).toBeCloseTo(area.right, 0);
		await expect(Math.min(...tiles.map(({ top }) => top))).toBeCloseTo(area.top, 0);
		await expect(Math.max(...tiles.map(({ bottom }) => bottom))).toBeCloseTo(area.bottom, 0);
	});
}

/** Checks that the tiles are neither flat nor narrow. */
async function expectWellShapedTiles(canvasElement: HTMLElement): Promise<void> {
	const ratios = [...canvasElement.querySelectorAll('.lk-participant-tile')].map((tile) => {
		const { width, height } = tile.getBoundingClientRect();

		return width / height;
	});

	await expect(Math.min(...ratios)).toBeGreaterThan(0.6);
	await expect(Math.max(...ratios)).toBeLessThan(2.6);
}

/** The number of participants from the toolbar. */
export const Default: Story = {};

/** One participant. */
export const OneParticipant: Story = {
	globals: { participantCount: '1' },
	play: async ({ canvasElement }) => {
		await expectFilledGrid(canvasElement, 1);
	},
};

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
export const NineParticipants: Story = {
	globals: { participantCount: '9' },
	play: async ({ canvasElement }) => {
		await expectFilledGrid(canvasElement, 9);
	},
};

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

/** A low grid shows fewer rows, so that the tiles are not flat. */
export const LowGrid: Story = {
	globals: { participantCount: '37' },
	decorators: [() => ({ template: '<div style="block-size: 26rem"><story /></div>' })],
	play: async ({ canvasElement }) => {
		await expectFilledGrid(canvasElement, 6);
		await expectWellShapedTiles(canvasElement);
	},
};

/** A grid of the width of a phone. */
export const PhoneGrid: Story = {
	globals: { participantCount: '37' },
	decorators: [
		() => ({
			template:
				'<div style="block-size: 37rem; inline-size: 24rem; max-inline-size: 100%"><story /></div>',
		}),
	],
	play: async ({ canvasElement }) => {
		await expectFilledGrid(canvasElement, 8);
		await expectWellShapedTiles(canvasElement);
	},
};

/** Four participants on a page. */
export const FourTilesPerPage: Story = {
	globals: { participantCount: '37' },
	args: { maxTilesPerPage: 4 },
};

/** Tiles that keep a ratio of 16:9. */
export const TileAspectRatio: Story = {
	globals: { participantCount: '4' },
	decorators: [
		() => ({
			template: '<div style="block-size: 100%; --vlk-tile-aspect-ratio: 16 / 9"><story /></div>',
		}),
	],
	play: async ({ canvasElement }) => {
		await waitFor(async () => {
			const tiles = [...canvasElement.querySelectorAll('.lk-participant-tile')];

			await expect(tiles).toHaveLength(4);

			const ratios = tiles.map((tile) => {
				const { width, height } = tile.getBoundingClientRect();

				return width / height;
			});

			await expect(Math.min(...ratios)).toBeCloseTo(16 / 9, 1);
			await expect(Math.max(...ratios)).toBeCloseTo(16 / 9, 1);
		});
	},
};
