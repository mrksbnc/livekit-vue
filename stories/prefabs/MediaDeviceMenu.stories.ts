import { withRoom } from '#stories/support/decorators';
import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { MediaDeviceMenu } from '@/components';

const meta = {
	title: 'Prefabs/MediaDeviceMenu',
	component: MediaDeviceMenu,
	decorators: [withRoom],
	argTypes: {
		kind: {
			control: 'inline-radio',
			options: [undefined, 'audioinput', 'videoinput', 'audiooutput'],
		},
	},
	args: { requestPermissions: false, disabled: false },
} satisfies Meta<typeof MediaDeviceMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllInputs: Story = {};

export const Microphones: Story = {
	args: { kind: 'audioinput' },
};

export const Disabled: Story = {
	args: { disabled: true },
};
