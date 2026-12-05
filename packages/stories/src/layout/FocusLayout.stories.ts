import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect, fn } from 'storybook/test';
import { h } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { useFirstCameraTrack } from '#stories/support/tracks.ts';
import { FocusLayout } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/FocusLayout',
	component: FocusLayout,
	decorators: [withLayout, withRoom],
	argTypes: {
		trackRef: {
			description:
				'The track to show. Without it, the component reads the track reference context.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		size: { description: 'The size of the tile.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		...eventArgTypes({
			participantClick: 'Emitted with the `participant` and the `track` when you click the tile.',
		}),
	},
	args: { unstyled: false, onParticipantClick: fn() },
	render: (args) => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined
					? null
					: h('div', { style: { width: 'min(640px, 90vw)' } }, [
							h(FocusLayout, { ...args, trackRef: trackRef.value }),
						]);
		},
	}),
} satisfies Meta<typeof FocusLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The camera of the local participant. */
export const Default: Story = {
	play: async ({ args, canvas, userEvent }) => {
		await userEvent.click(await canvas.findByText('local-name'));
		await expect(args.onParticipantClick).toHaveBeenCalledOnce();
	},
};
