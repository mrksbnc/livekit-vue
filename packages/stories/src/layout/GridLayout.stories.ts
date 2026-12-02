import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { h } from 'vue';

import { withLayout, withRoom, withStage } from '#stories/support/decorators';
import { useCameraTracks } from '#stories/support/tracks';
import { GridLayout } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Layout/GridLayout',
	component: GridLayout,
	decorators: [withStage, withLayout, withRoom],
	parameters: { layout: 'fullscreen' },
	args: { tracks: [] },
	render: (args) => ({
		setup() {
			const tracks = useCameraTracks();

			return () => h(GridLayout, { ...args, tracks: tracks.value });
		},
	}),
} satisfies Meta<typeof GridLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const OneParticipant: Story = { globals: { participantCount: '1' } };

export const TwoParticipants: Story = { globals: { participantCount: '2' } };

export const ThreeParticipants: Story = { globals: { participantCount: '3' } };

export const FiveParticipants: Story = { globals: { participantCount: '5' } };

export const SixParticipants: Story = { globals: { participantCount: '6' } };

export const SevenParticipants: Story = { globals: { participantCount: '7' } };

export const EightParticipants: Story = { globals: { participantCount: '8' } };

export const NineParticipants: Story = { globals: { participantCount: '9' } };

export const TwoPages: Story = { globals: { participantCount: '12' } };
