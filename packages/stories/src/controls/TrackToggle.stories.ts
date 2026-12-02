import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { Track } from 'livekit-client';
import { fn } from 'storybook/test';
import { h } from 'vue';

import { withRoom } from '#stories/support/decorators';
import { TrackToggle } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/TrackToggle',
	component: TrackToggle,
	decorators: [withRoom],
	argTypes: {
		source: {
			control: 'inline-radio',
			options: [Track.Source.Microphone, Track.Source.Camera, Track.Source.ScreenShare],
		},
	},
	args: {
		source: Track.Source.Microphone,
		showIcon: true,
		onChange: fn(),
		onDeviceError: fn(),
	},
} satisfies Meta<typeof TrackToggle>;

export default meta;

type Story = StoryObj<typeof meta>;

function withLabel(label: string): Story['render'] {
	return (args) => ({
		setup() {
			return () => h(TrackToggle, args, { default: () => label });
		},
	});
}

export const Microphone: Story = {
	render: withLabel('Microphone'),
};

export const Camera: Story = {
	args: { source: Track.Source.Camera },
	render: withLabel('Camera'),
};

export const ScreenShare: Story = {
	args: { source: Track.Source.ScreenShare },
	render: withLabel('Share screen'),
};

export const WithoutIcon: Story = {
	args: { showIcon: false },
	render: withLabel('Microphone'),
};
