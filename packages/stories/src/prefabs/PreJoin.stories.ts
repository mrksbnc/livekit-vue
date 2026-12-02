import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';
import { ref } from 'vue';

import { PreJoin } from '@mrksbnc/livekit-vue';
import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

import dawn from '../../../../apps/playground/assets/backgrounds/dawn.jpg';
import lagoon from '../../../../apps/playground/assets/backgrounds/lagoon.jpg';
import studio from '../../../../apps/playground/assets/backgrounds/studio.jpg';

const IMAGES = [
	{ url: dawn, label: 'Dawn' },
	{ url: lagoon, label: 'Lagoon' },
	{ url: studio, label: 'Studio' },
];

const meta = {
	title: 'Prefabs/PreJoin',
	component: PreJoin,
	args: {
		persistUserChoices: false,
		defaults: { username: '', audioEnabled: false, videoEnabled: false },
		joinLabel: 'Join room',
		micLabel: 'Microphone',
		camLabel: 'Camera',
		userLabel: 'Username',
		onSubmit: fn(),
		onError: fn(),
	},
} satisfies Meta<typeof PreJoin>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const WithUsername: Story = {
	args: {
		defaults: { username: 'Ada', audioEnabled: false, videoEnabled: false },
	},
};

export const WithBackgroundEffects: Story = {
	args: {
		defaults: { username: 'Ada', audioEnabled: false, videoEnabled: true },
	},
	render: (args) => ({
		components: { PreJoin, BackgroundEffectSelect },
		setup() {
			const effect = ref<BackgroundEffect>({ mode: 'blur' });

			return { args, effect, images: IMAGES };
		},
		template: `
			<PreJoin v-bind="args">
				<template #camera-menu="{ track }">
					<BackgroundEffectSelect v-model:effect="effect" :track="track" :images="images" />
				</template>
			</PreJoin>
		`,
	}),
};
