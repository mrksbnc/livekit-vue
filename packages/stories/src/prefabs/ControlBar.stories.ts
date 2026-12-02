import type { Meta, StoryObj } from '@storybook/vue3-vite';

import { withLayout, withRoom } from '#stories/support/decorators';
import { ControlBar } from '@mrksbnc/livekit-vue';

const meta = {
	title: 'Prefabs/ControlBar',
	component: ControlBar,
	decorators: [withLayout, withRoom],
	argTypes: {
		variation: { control: 'inline-radio', options: ['minimal', 'verbose', 'textOnly'] },
	},
	args: {
		variation: 'minimal',
		saveUserChoices: false,
		controls: {
			microphone: true,
			camera: true,
			screenShare: true,
			chat: true,
			settings: false,
			leave: true,
		},
	},
} satisfies Meta<typeof ControlBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Minimal: Story = {};

export const Verbose: Story = {
	args: { variation: 'verbose' },
};

export const TextOnly: Story = {
	args: { variation: 'textOnly' },
};

export const LeaveOnly: Story = {
	args: {
		controls: { microphone: false, camera: false, screenShare: false, chat: false, leave: true },
	},
};

export const WithMenuSlots: Story = {
	render: (args) => ({
		components: { ControlBar },
		setup: () => ({ args }),
		template: `
			<ControlBar v-bind="args">
				<template #microphone-menu="{ close }">
					<div class="lk-device-menu-heading">Audio</div>
					<button type="button" class="lk-button" @click="close">Noise filter</button>
				</template>
				<template #camera-menu="{ close }">
					<div class="lk-device-menu-heading">Effects</div>
					<button type="button" class="lk-button" @click="close">Blur my background</button>
				</template>
			</ControlBar>
		`,
	}),
};
