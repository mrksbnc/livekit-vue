import { withLayout, withRoom } from '#stories/support/decorators';
import { useFirstCameraTrack } from '#stories/support/tracks';
import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { ParticipantTile } from '@/components';

const meta = {
	title: 'Participant/ParticipantTile',
	component: ParticipantTile,
	decorators: [withLayout, withRoom],
	args: { disableSpeakingIndicator: false },
	render: (args) => ({
		setup() {
			const trackRef = useFirstCameraTrack();

			return () =>
				trackRef.value === undefined
					? null
					: h('div', { style: { width: '480px' } }, [
							h(ParticipantTile, { ...args, trackRef: trackRef.value }),
						]);
		},
	}),
} satisfies Meta<typeof ParticipantTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Small: Story = {
	args: { size: 'sm' },
};
