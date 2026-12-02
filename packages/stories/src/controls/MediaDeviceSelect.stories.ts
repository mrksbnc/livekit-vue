import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';

import { withRoom } from '#stories/support/decorators';
import { MediaDeviceSelect } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Controls/MediaDeviceSelect',
	component: MediaDeviceSelect,
	decorators: [withRoom],
	argTypes: {
		kind: { control: 'inline-radio', options: ['audioinput', 'videoinput', 'audiooutput'] },
	},
	args: {
		kind: 'audioinput',
		requestPermissions: false,
		'onUpdate:activeDeviceId': fn(),
	},
} satisfies Meta<typeof MediaDeviceSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Microphones: Story = {};

export const Cameras: Story = {
	args: { kind: 'videoinput' },
};

export const Speakers: Story = {
	args: { kind: 'audiooutput' },
};
