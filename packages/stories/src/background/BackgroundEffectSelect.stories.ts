import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { createLocalVideoTrack, type LocalVideoTrack } from 'livekit-client';
import { onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue';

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
	title: 'Background/BackgroundEffectSelect',
	component: BackgroundEffectSelect,
	args: { images: IMAGES },
	argTypes: {
		size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
	},
	decorators: [() => ({ template: '<div style="max-width: 20rem"><story /></div>' })],
} satisfies Meta<typeof BackgroundEffectSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithoutCamera: Story = {};

export const WithCamera: Story = {
	render: (args) => ({
		components: { BackgroundEffectSelect },
		setup() {
			const track = shallowRef<LocalVideoTrack | undefined>();
			const effect = ref<BackgroundEffect>({ mode: 'blur' });
			const video = useTemplateRef<HTMLVideoElement>('video');
			const error = ref<string | undefined>();

			async function start(): Promise<void> {
				try {
					const created = await createLocalVideoTrack({ resolution: { width: 640, height: 360 } });

					if (video.value !== null) {
						created.attach(video.value);
					}
					track.value = created;
				} catch (reason: unknown) {
					error.value = reason instanceof Error ? reason.message : String(reason);
				}
			}

			onBeforeUnmount(() => {
				track.value?.stop();
			});

			return { args, track, effect, error, start };
		},
		template: `
			<div style="display: grid; gap: 1rem">
				<video
					ref="video"
					muted
					playsinline
					style="inline-size: 100%; aspect-ratio: 16 / 9; background: #111; border-radius: 0.5rem; transform: scaleX(-1)"
				/>
				<button v-if="track === undefined" type="button" class="lk-button" @click="start">
					Start the camera
				</button>
				<p v-if="error" role="alert">{{ error }}</p>
				<BackgroundEffectSelect v-bind="args" v-model:effect="effect" :track="track" />
			</div>
		`,
	}),
};

export const CustomOptions: Story = {
	render: (args) => ({
		components: { BackgroundEffectSelect },
		setup: () => ({ args }),
		template: `
			<BackgroundEffectSelect v-bind="args">
				<template #heading>Choose a background</template>
				<template #option="{ label, active, select }">
					<button type="button" class="lk-button" :aria-pressed="active" @click="select">
						{{ label }}
					</button>
				</template>
			</BackgroundEffectSelect>
		`,
	}),
};
