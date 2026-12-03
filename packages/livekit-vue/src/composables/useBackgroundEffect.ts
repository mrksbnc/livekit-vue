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
	};
}

export interface UseBackgroundEffectProps {
	readonly track: MaybeRefOrGetter<LocalVideoTrack | undefined>;
	readonly effect?: Ref<BackgroundEffect>;
	readonly blurRadius?: number;
	readonly processorOptions?: BackgroundEffectProcessorOptions;
}

export interface UseBackgroundEffect {
	readonly effect: Ref<BackgroundEffect>;
	readonly isSupported: boolean;
	readonly isPending: Readonly<Ref<boolean>>;
	readonly error: Readonly<Ref<Error | undefined>>;
	readonly setEffect: (effect: BackgroundEffect) => Promise<void>;
}

export const BACKGROUND_PROCESSOR_NAME = 'lk-background-effect';

/** The radius of the default, strong blur, in pixels. */
export const DEFAULT_BLUR_RADIUS = 48;

/** The radius of the light blur, in pixels: the shapes behind you stay readable. */
export const LIGHT_BLUR_RADIUS = 12;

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

	async function apply(track: LocalVideoTrack, next: BackgroundEffect): Promise<void> {
		const current = track.getProcessor();

		if (next.mode === BACKGROUND_EFFECT_MODE.NONE) {
			if (isBackgroundProcessor(current)) {
				await track.stopProcessor();
			}

			return;
		}

		const options = toSwitchOptions(next, blurRadius);

		if (isBackgroundProcessor(current)) {
			await current.switchTo(options);

			return;
		}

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
	};

	return background;
}
