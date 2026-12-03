import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { fn } from 'storybook/test';
import { ref } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types';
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
	argTypes: {
		defaults: {
			description: 'The choices to start with.',
			control: 'object',
			table: { type: { summary: 'Partial<PreJoinChoices>' } },
		},
		validate: {
			description:
				'Returns whether the choices are valid. Without it, a username that is not empty is valid.',
			control: false,
			table: { type: { summary: '(values: PreJoinChoices) => boolean' } },
		},
		debug: { description: 'Shows the choices as text below the form.', control: 'boolean' },
		joinLabel: { description: 'The label of the join button.', control: 'text' },
		micLabel: {
			description: 'The label of the microphone button, until the name of the device is known.',
			control: 'text',
		},
		camLabel: {
			description: 'The label of the camera button, until the name of the device is known.',
			control: 'text',
		},
		speakerLabel: {
			description: 'The label of the speaker button, until the name of the device is known.',
			control: 'text',
		},
		userLabel: { description: 'The label of the username field.', control: 'text' },
		persistUserChoices: {
			description: 'Saves the choices for the next visit.',
			control: 'boolean',
		},
		videoProcessor: {
			description: 'The processor for the camera preview.',
			control: false,
			table: { type: { summary: 'TrackProcessor<Track.Kind.Video>' } },
		},
		size: { description: 'The size of the form.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		placeholder: {
			description: 'Replaces the avatar that shows while the camera is off.',
			control: false,
		},
		'microphone-menu': {
			description: 'Items at the end of the microphone menu. Gets `track` and `close`.',
			control: false,
		},
		'camera-menu': {
			description: 'Items at the end of the camera menu. Gets `track` and `close`.',
			control: false,
		},
		...eventArgTypes({
			submit: 'Emitted with the choices when you join.',
			error: 'Emitted when a device cannot start.',
		}),
	},
	args: {
		persistUserChoices: false,
		defaults: { username: '', audioEnabled: false, videoEnabled: false },
		joinLabel: 'Join room',
		micLabel: 'Microphone',
		camLabel: 'Camera',
		speakerLabel: 'Speaker',
		userLabel: 'Username',
		onSubmit: fn(),
		onError: fn(),
	},
} satisfies Meta<typeof PreJoin>;

export default meta;

type Story = StoryObj<typeof meta>;

/** An empty form. */
export const Default: Story = {};

/** A form with a username, so the join button is enabled. */
export const WithUsername: Story = {
	args: {
		defaults: { username: 'Ada', audioEnabled: false, videoEnabled: false },
	},
};

/** Background effects for the preview, in the camera menu. */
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
