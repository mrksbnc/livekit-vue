import { log } from '@livekit/components-core';
import {
	BackgroundProcessor,
	supportsBackgroundProcessors,
	type BackgroundProcessorWrapper,
	type SegmenterOptions,
	type SwitchBackgroundProcessorOptions,
} from '@livekit/track-processors';
import type { LocalVideoTrack } from 'livekit-client';
import { readonly, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';

import { warmUpBackgroundEffect } from '#/internal/background-warm-up.ts';

export const BACKGROUND_EFFECT_MODE = {
	NONE: 'none',
	BLUR: 'blur',
	IMAGE: 'image',
} as const;

export interface BackgroundEffectNone {
	readonly mode: typeof BACKGROUND_EFFECT_MODE.NONE;
}

export interface BackgroundEffectBlur {
	readonly mode: typeof BACKGROUND_EFFECT_MODE.BLUR;
	readonly radius?: number;
}

export interface BackgroundEffectImage {
	readonly mode: typeof BACKGROUND_EFFECT_MODE.IMAGE;
	readonly imageUrl: string;
}

/** The groups of a background menu: the blur levels, and the background images. */
export const BACKGROUND_EFFECT_GROUP = {
	BLUR: 'blur',
	IMAGES: 'images',
} as const;

export type BackgroundEffectGroup =
	(typeof BACKGROUND_EFFECT_GROUP)[keyof typeof BACKGROUND_EFFECT_GROUP];

export type BackgroundEffect = BackgroundEffectNone | BackgroundEffectBlur | BackgroundEffectImage;

export interface BackgroundEffectProcessorOptions {
	readonly segmenterOptions?: SegmenterOptions;
	readonly assetPaths?: {
		readonly tasksVisionFileSet?: string;
		readonly modelAssetPath?: string;
		/**
		 * The URL of the MediaPipe tasks-vision module, for the warm-up. The default is
		 * `vision_bundle.mjs` next to the folder of the file set, where the package has it.
		 */
		readonly tasksVisionModule?: string;
	};
}

export interface UseBackgroundEffectProps {
	readonly track: MaybeRefOrGetter<LocalVideoTrack | undefined>;
	readonly effect?: Ref<BackgroundEffect>;
	readonly blurRadius?: number;
	readonly processorOptions?: BackgroundEffectProcessorOptions;
	/**
	 * Compiles the effect on a worker thread before the first effect starts, so that the page does
	 * not freeze while the GPU compiles the model. Default: `true`.
	 */
	readonly warmUp?: boolean;
}

export interface UseBackgroundEffect {
	readonly effect: Ref<BackgroundEffect>;
	readonly isSupported: boolean;
	/** An effect is being prepared or applied. The camera shows the effect it had before. */
	readonly isPending: Readonly<Ref<boolean>>;
	readonly error: Readonly<Ref<Error | undefined>>;
	readonly setEffect: (effect: BackgroundEffect) => Promise<void>;
	/**
	 * Starts the warm-up now. Call it when the user is likely to pick an effect, such as when the
	 * menu opens: the first effect then starts without a wait. Without a call, the first effect
	 * starts the warm-up and waits for it.
	 */
	readonly prepare: () => Promise<void>;
}

export const BACKGROUND_PROCESSOR_NAME = 'lk-background-effect';

/** The radius of the default, strong blur, in pixels. */
export const DEFAULT_BLUR_RADIUS = 48;

/** The radius of the light blur, in pixels: the shapes behind you stay readable. */
export const LIGHT_BLUR_RADIUS = 12;

/**
 * How long a processor stays on the track after the effect is turned off. Until then it passes the
 * frames on as they are, and the next effect starts at once.
 */
export const BACKGROUND_PROCESSOR_RELEASE_MILLISECONDS = 30_000;

const DISABLED: SwitchBackgroundProcessorOptions = { mode: 'disabled' };

/** One timer for each track, for every user of the composable. */
const releases = new WeakMap<LocalVideoTrack, ReturnType<typeof setTimeout>>();

function cancelRelease(track: LocalVideoTrack): void {
	clearTimeout(releases.get(track));
	releases.delete(track);
}

/**
 * Removes the processor later. To stop and start a processor blocks the page for a moment each
 * time, so a user who tries the effects in turn must not pay that for each click.
 */
function scheduleRelease(track: LocalVideoTrack): void {
	cancelRelease(track);
	releases.set(
		track,
		setTimeout(() => {
			releases.delete(track);

			const current = track.getProcessor();

			// Another user of the composable may have turned an effect on in the meantime.
			if (isBackgroundProcessor(current) && current.mode === DISABLED.mode) {
				track.stopProcessor().catch((error: unknown) => {
					log.warn('Background effect: error removing the processor', error);
				});
			}
		}, BACKGROUND_PROCESSOR_RELEASE_MILLISECONDS),
	);
}

function isBackgroundProcessor(processor: unknown): processor is BackgroundProcessorWrapper {
	return (
		typeof processor === 'object' &&
		processor !== null &&
		'name' in processor &&
		processor.name === BACKGROUND_PROCESSOR_NAME &&
		'switchTo' in processor
	);
}

function toSwitchOptions(
	effect: BackgroundEffectBlur | BackgroundEffectImage,
	blurRadius: number,
): SwitchBackgroundProcessorOptions {
	if (effect.mode === BACKGROUND_EFFECT_MODE.BLUR) {
		return { mode: 'background-blur', blurRadius: effect.radius ?? blurRadius };
	}

	return { mode: 'virtual-background', imagePath: effect.imageUrl };
}

export function useBackgroundEffect(props: UseBackgroundEffectProps): UseBackgroundEffect {
	const effect = props.effect ?? ref<BackgroundEffect>({ mode: BACKGROUND_EFFECT_MODE.NONE });
	const isSupported = supportsBackgroundProcessors();
	const isPending = ref<boolean>(false);
	const error = ref<Error | undefined>();
	const blurRadius = props.blurRadius ?? DEFAULT_BLUR_RADIUS;

	let queue: Promise<void> = Promise.resolve();
	let pendingCount = 0;

	async function prepare(): Promise<void> {
		if (isSupported && props.warmUp !== false) {
			await warmUpBackgroundEffect(props.processorOptions);
		}
	}

	async function apply(track: LocalVideoTrack, next: BackgroundEffect): Promise<void> {
		const current = track.getProcessor();

		if (next.mode === BACKGROUND_EFFECT_MODE.NONE) {
			if (isBackgroundProcessor(current)) {
				await current.switchTo(DISABLED);
				scheduleRelease(track);
			}

			return;
		}

		const options = toSwitchOptions(next, blurRadius);

		cancelRelease(track);

		if (isBackgroundProcessor(current)) {
			await current.switchTo(options);

			return;
		}

		// The camera stays as it is until the effect is ready to start without a freeze.
		await prepare();

		const processor = BackgroundProcessor(
			{ ...props.processorOptions, ...options },
			BACKGROUND_PROCESSOR_NAME,
		);

		await track.setProcessor(processor);
	}

	function schedule(track: LocalVideoTrack | undefined, next: BackgroundEffect): void {
		if (track === undefined || !isSupported) {
			return;
		}

		if (next.mode !== BACKGROUND_EFFECT_MODE.NONE) {
			cancelRelease(track);
		}

		pendingCount += 1;
		isPending.value = true;

		queue = queue
			.then(() => apply(track, next))
			.then(() => {
				error.value = undefined;
			})
			.catch((reason: unknown) => {
				const failure = reason instanceof Error ? reason : new Error(String(reason));

				log.error('Background effect: error applying the effect', failure);
				error.value = failure;
			})
			.finally(() => {
				pendingCount -= 1;
				isPending.value = pendingCount > 0;
			});
	}

	async function setEffect(next: BackgroundEffect): Promise<void> {
		effect.value = next;

		await queue;
	}

	watch(
		() => toValue(props.track),
		(track) => {
			schedule(track, effect.value);
		},
		{ immediate: true },
	);

	watch(
		effect,
		(next) => {
			schedule(toValue(props.track), next);
		},
		{ flush: 'sync' },
	);

	const background: UseBackgroundEffect = {
		effect,
		isSupported,
		isPending: readonly(isPending),
		error: readonly(error),
		setEffect,
		prepare,
	};

	return background;
}
