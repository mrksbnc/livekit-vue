import type { Meta, StoryObj } from '@storybook/vue3-vite';
import { createLocalVideoTrack, type LocalVideoTrack } from 'livekit-client';
import { fn } from 'storybook/test';
import { onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types';
import {
	BackgroundEffectSelect,
	DEFAULT_BLUR_RADIUS,
	LIGHT_BLUR_RADIUS,
	type BackgroundEffect,
} from '@mrksbnc/livekit-vue/background';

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
	argTypes: {
		track: {
			description:
				'The local camera track to apply the effect to. Without it, every option is disabled.',
			control: false,
			table: { type: { summary: 'LocalVideoTrack' } },
		},
		images: {
			description:
				'The background images. Each has a `url`, a `label` and an optional `thumbnailUrl`.',
			control: 'object',
		},
		blurRadius: { description: 'The radius of the strong blur, in pixels.', control: 'number' },
		lightBlurRadius: { description: 'The radius of the light blur, in pixels.', control: 'number' },
		processorOptions: {
			description: 'The segmenter options and asset paths of the background processor.',
			control: 'object',
		},
		allowUpload: {
			description: 'Shows a button that applies an image file from the device.',
			control: 'boolean',
		},
		effect: {
			description: 'The active effect. Bind it with `v-model:effect`.',
			control: 'object',
		},
		size: { description: 'The size of the options.', control: 'inline-radio' },
		unstyled: { description: 'Removes the `lk-*` classes.', control: 'boolean' },
		heading: { description: 'Replaces the heading, `Background`.', control: false },
		unsupported: {
			description: 'Replaces the text shown when the browser cannot apply an effect.',
			control: false,
		},
		'group-heading': {
			description: 'Replaces the heading of each group. Gets `group` and `label`.',
			control: false,
		},
		option: {
			description:
				'Replaces the button of each option. Gets `effect`, `label`, `active` and `select`.',
			control: false,
		},
		...eventArgTypes({
			'update:effect': 'Emitted with the effect that you select.',
			error: 'Emitted when the processor cannot apply the effect.',
			upload:
				'Emitted with the image file that you upload. The slot of the same name replaces the label of the upload button.',
		}),
	},
	args: {
		images: IMAGES,
		blurRadius: DEFAULT_BLUR_RADIUS,
		lightBlurRadius: LIGHT_BLUR_RADIUS,
		allowUpload: true,
		'onUpdate:effect': fn(),
		onError: fn(),
		onUpload: fn(),
	},
	decorators: [() => ({ template: '<div style="max-width: 20rem"><story /></div>' })],
} satisfies Meta<typeof BackgroundEffectSelect>;

export default meta;

type Story = StoryObj<typeof meta>;

/** Without a track, every option is disabled. */
export const WithoutCamera: Story = {};

/** Without the upload button. */
export const WithoutUpload: Story = {
	args: { allowUpload: false },
};

/** Applies the effect to your camera. Select the button to start it. */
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

/** Replaces the heading and the option buttons through the slots. */
export const CustomOptions: Story = {
	render: (args) => ({
		components: { BackgroundEffectSelect },
		setup: () => ({ args }),
		template: `
			<BackgroundEffectSelect v-bind="args">
				<template #heading>Choose a background</template>
				<template #option="{ label, active, select }">
					<button
						type="button"
						class="lk-button"
						style="inline-size: 100%; padding-inline: 0; font-size: 0.75rem"
						:aria-pressed="active"
						@click="select"
					>
						{{ label }}
					</button>
				</template>
			</BackgroundEffectSelect>
		`,
	}),
};
