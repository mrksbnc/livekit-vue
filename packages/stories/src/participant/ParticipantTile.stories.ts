import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { useCameraTracks, useFirstCameraTrack } from '#stories/support/tracks.ts';
import { ParticipantTile } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Participant/ParticipantTile',
	component: ParticipantTile,
	decorators: [withLayout, withRoom],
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
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined
					? null
					: h('div', { style: { width: 'min(480px, 90vw)' } }, [
							h(ParticipantTile, { ...args, trackRef: trackRef.value }),
						]);
		},
	}),
} satisfies Meta<typeof ParticipantTile>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The camera of the local participant. */
export const Default: Story = {};

/** The participant has a raised hand. */
export const RaisedHand: Story = {
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => {
				const trackRef = tracks.value[1];

				return trackRef === undefined
					? null
					: h('div', { style: { width: 'min(480px, 90vw)' } }, [
							h(ParticipantTile, { ...args, trackRef }),
						]);
			};
		},
	}),
	parameters: { raisedHands: [0] },
	play: async ({ canvas }) => {
		await expect(await canvas.findByRole('img', { name: 'Raised hand' })).toBeVisible();
	},
};

/** A small tile. */
export const Small: Story = {
	args: { size: 'sm' },
};

/** The size of a tile in a carousel. The name does not cover the avatar. */
export const Thumbnail: Story = {
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => {
				const [, trackRef] = tracks.value;

				return trackRef === undefined
					? null
					: h('div', { style: { display: 'grid', blockSize: '104px', inlineSize: '160px' } }, [
							h(ParticipantTile, { ...args, trackRef }),
						]);
			};
		},
	}),
	play: async ({ canvas, canvasElement }) => {
		const name = await canvas.findByText('Ada Lovelace');
		const avatar = canvasElement.querySelector('.lk-participant-avatar');
		const label = name.closest('.lk-participant-metadata-item');

		if (avatar === null || label === null) {
			throw new Error('The tile has no avatar or no name.');
		}

		await expect(avatar.getBoundingClientRect().bottom).toBeLessThanOrEqual(
			label.getBoundingClientRect().top,
		);
		await expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
	},
};
