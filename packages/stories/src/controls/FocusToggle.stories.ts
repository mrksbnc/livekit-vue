import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { expect } from 'storybook/test';
import { h } from 'vue';

import { withLayout, withRoom } from '#stories/support/decorators.ts';
import { useFirstCameraTrack } from '#stories/support/tracks.ts';
import {
	FocusToggle,
	FocusToggleIcon,
	ParticipantTile,
	UnfocusToggleIcon,
} from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/FocusToggle',
	component: FocusToggle,
	decorators: [withLayout, withRoom],
	argTypes: {
		trackRef: {
			description:
				'The track to pin. Without it, the component reads the track reference context. Read on mount.',
			control: false,
			table: { type: { summary: 'TrackReferenceOrPlaceholder' } },
		},
		size: { description: 'The size of the button.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		default: { description: 'Replaces the icon. Gets `inFocus`.', control: false },
	},
	args: { unstyled: false },
	render: (args) => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined ? null : h(FocusToggle, { ...args, trackRef: trackRef.value });
		},
	}),
} satisfies Meta<typeof FocusToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

/** The track is not pinned. */
export const Default: Story = {};

/** A click pins the track, and the button becomes `Unpin`. */
export const Pinned: Story = {
	play: async ({ canvas, userEvent }) => {
		await userEvent.click(await canvas.findByRole('button', { name: 'Pin' }));
		await expect(await canvas.findByRole('button', { name: 'Unpin' })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
	},
};

/** `ParticipantTile` includes the button. Hover over the tile to show it. */
export const InsideTile: Story = {
	render: () => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined
					? null
					: h('div', { style: { width: 'min(480px, 90vw)' } }, [
							h(ParticipantTile, { trackRef: trackRef.value }),
						]);
		},
	}),
};

/** The default slot replaces the icon. */
export const CustomIcon: Story = {
	render: (args) => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined
					? null
					: h(
							FocusToggle,
							{ ...args, trackRef: trackRef.value },
							{
								default: ({ inFocus }: { inFocus: boolean }) =>
									h(inFocus ? UnfocusToggleIcon : FocusToggleIcon),
							},
						);
		},
	}),
};
