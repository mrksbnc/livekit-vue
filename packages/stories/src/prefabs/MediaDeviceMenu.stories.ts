import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withRoom } from '#stories/support/decorators';
import { MediaDeviceMenu } from '@mrksbnc/livekit-vue';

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

export const WithExtraItems: Story = {
	args: { kind: 'videoinput' },
	render: (args) => ({
		components: { MediaDeviceMenu },
		setup: () => ({ args }),
		template: `
			<MediaDeviceMenu v-bind="args">
				<template #append="{ close }">
					<div class="lk-device-menu-heading">Effects</div>
					<button type="button" class="lk-button" @click="close">Mirror my video</button>
				</template>
			</MediaDeviceMenu>
		`,
	}),
};
