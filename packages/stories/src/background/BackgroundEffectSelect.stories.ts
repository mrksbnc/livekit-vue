import type { Meta, StoryObj } from '@storybook/vue3-vite';
import {
	createLocalVideoTrack,
	LocalVideoTrack,
	type Track,
	type TrackProcessor,
} from 'livekit-client';
import { expect, fn, waitFor } from 'storybook/test';
import { markRaw, onBeforeUnmount, ref, shallowRef, useTemplateRef } from 'vue';

import { eventArgTypes } from '#stories/support/arg-types.ts';
import {
	BACKGROUND_PROCESSOR_NAME,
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
		warmUp: {
			description:
				'Compiles the effect on a worker thread before the first effect starts, so that the page does not freeze.',
			control: 'boolean',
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
				'Replaces the button of each option. Gets `effect`, `label`, `active`, `pending` and `select`.',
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

/** A background processor that never applies an effect. */
const SLOW_PROCESSOR = {
	name: BACKGROUND_PROCESSOR_NAME,
	mode: 'disabled',
	init: () => Promise.resolve(),
	restart: () => Promise.resolve(),
	destroy: () => Promise.resolve(),
	switchTo: () => new Promise<void>(() => {}),
} satisfies TrackProcessor<Track.Kind.Video> & Record<string, unknown>;

/** A camera whose effect never starts, to show an option while its effect is on the way. */
class SlowEffectCamera extends LocalVideoTrack {
	override getProcessor(): TrackProcessor<Track.Kind.Video> {
		return SLOW_PROCESSOR;
	}
}

function cameraWithSlowEffect(): LocalVideoTrack {
	const [mediaTrack] = document.createElement('canvas').captureStream().getVideoTracks();

	if (mediaTrack === undefined) {
		throw new Error('The browser can not capture a canvas.');
	}

	// Storybook and Vue make objects reactive, and a track of the LiveKit client must stay raw.
	return markRaw(new SlowEffectCamera(mediaTrack));
}

/**
 * While an effect starts, its option shows three dots, and the camera keeps the effect it had. The
 * first effect of a page takes the longest: the browser compiles it, on a worker thread.
 */
export const Applying: Story = {
	args: {
		effect: { mode: 'blur' },
		// Nothing to compile on the CPU, so the story loads no model.
		processorOptions: { segmenterOptions: { delegate: 'CPU' } },
	},
	render: (args) => ({
		components: { BackgroundEffectSelect },
		setup() {
			const track = cameraWithSlowEffect();

			onBeforeUnmount(() => {
				track.stop();
			});

			return { args, track };
		},
		template: '<BackgroundEffectSelect v-bind="args" :track="track" />',
	}),
	play: async ({ canvas }) => {
		const option = await canvas.findByRole('button', { name: 'Blur' });

		await expect(option).toHaveAttribute('data-lk-pending', 'true');
		// The dots fade in after a moment, so that a quick effect does not flash them.
		await waitFor(() => expect(option.querySelector('.lk-loading-dots')).toBeVisible());
		await expect(canvas.getByRole('status')).toHaveTextContent('Applying the effect');
	},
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
