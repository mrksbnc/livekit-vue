<template>
	<div
		v-bind="styleAttrs"
		:data-lk-pending="isPending"
		:aria-busy="isPending"
		@pointerenter.once="prepareOnIntent"
		@focusin.once="prepareOnIntent"
	>
		<div
			v-if="!unstyled"
			class="lk-device-menu-heading"
		>
			<slot name="heading">{{ t('background.title') }}</slot>
		</div>
		<span
			class="lk-sr-only"
			role="status"
			>{{ isPending ? t('background.applying') : '' }}</span
		>
		<p
			v-if="!isSupported"
			class="lk-background-effect-unsupported"
		>
			<slot name="unsupported">{{ t('background.unsupported') }}</slot>
		</p>
		<template v-else>
			<section
				v-for="group in groups"
				:key="group.key"
				:class="unstyled ? undefined : 'lk-background-effect-group'"
			>
				<div
					:id="`${id}-${group.key}`"
					:class="unstyled ? undefined : 'lk-background-effect-group-heading'"
				>
					<slot
						name="group-heading"
						:group="group.key"
						:label="group.label"
						>{{ group.label }}</slot
					>
				</div>
				<ul
					v-if="group.options.length > 0"
					:aria-labelledby="`${id}-${group.key}`"
					:class="unstyled ? undefined : 'lk-background-effect-options'"
				>
					<li
						v-for="option in group.options"
						:key="option.key"
						:data-lk-active="isActive(option.effect)"
					>
						<slot
							name="option"
							:effect="option.effect"
							:label="option.label"
							:active="isActive(option.effect)"
							:pending="isPending && isActive(option.effect)"
							:select="() => select(option.effect)"
						>
							<button
								type="button"
								:class="unstyled ? undefined : 'lk-background-effect-option'"
								:data-lk-mode="option.effect.mode"
								:data-lk-blur="option.blur"
								:title="option.label"
								:aria-label="option.label"
								:aria-current="isActive(option.effect) ? 'true' : undefined"
								:data-lk-pending="isPending && isActive(option.effect)"
								:disabled="track === undefined"
								:style="
									option.thumbnail === undefined
										? undefined
										: { backgroundImage: `url(${JSON.stringify(option.thumbnail)})` }
								"
								@click="select(option.effect)"
							>
								<svg
									v-if="option.effect.mode === BACKGROUND_EFFECT_MODE.NONE"
									class="lk-icon"
									aria-hidden="true"
									focusable="false"
									viewBox="0 0 16 16"
									width="16"
									height="16"
									fill="none"
									stroke="currentColor"
									stroke-width="1.5"
								>
									<circle
										cx="8"
										cy="8"
										r="6"
									/>
									<path d="m3.8 12.2 8.4-8.4" />
								</svg>
								<svg
									v-else-if="option.effect.mode === BACKGROUND_EFFECT_MODE.BLUR"
									class="lk-icon"
									aria-hidden="true"
									focusable="false"
									viewBox="0 0 16 16"
									width="16"
									height="16"
									fill="currentColor"
								>
									<circle
										cx="8"
										cy="5.75"
										r="2.5"
									/>
									<path d="M3.75 14.5c0-2.6 1.9-4.5 4.25-4.5s4.25 1.9 4.25 4.5z" />
									<g :opacity="option.blur === BLUR_LEVEL.LIGHT ? 0.25 : 0.55">
										<circle
											cx="1.75"
											cy="2.5"
											r=".9"
										/>
										<circle
											cx="1.75"
											cy="6.25"
											r="1.1"
										/>
										<circle
											cx="1.75"
											cy="10"
											r=".9"
										/>
										<circle
											cx="1.75"
											cy="13.75"
											r=".7"
										/>
										<circle
											cx="14.25"
											cy="2.5"
											r=".9"
										/>
										<circle
											cx="14.25"
											cy="6.25"
											r="1.1"
										/>
										<circle
											cx="14.25"
											cy="10"
											r=".9"
										/>
										<circle
											cx="14.25"
											cy="13.75"
											r=".7"
										/>
										<circle
											cx="4.5"
											cy="1.5"
											r=".7"
										/>
										<circle
											cx="11.5"
											cy="1.5"
											r=".7"
										/>
									</g>
								</svg>
								<LoadingDots
									v-if="!unstyled && isPending && isActive(option.effect)"
									class="lk-background-effect-pending"
								/>
							</button>
						</slot>
					</li>
				</ul>
				<label
					v-if="group.key === GROUP.IMAGES && allowUpload"
					:class="unstyled ? undefined : 'lk-button lk-background-effect-upload'"
					:data-lk-disabled="track === undefined"
				>
					<input
						type="file"
						accept="image/*"
						:class="unstyled ? undefined : 'lk-sr-only'"
						:disabled="track === undefined"
						@change="onUpload"
					/>
					<svg
						v-if="!unstyled"
						class="lk-icon"
						aria-hidden="true"
						focusable="false"
						viewBox="0 0 16 16"
						width="16"
						height="16"
						fill="none"
						stroke="currentColor"
						stroke-width="1.5"
						stroke-linecap="round"
					>
						<path d="M8 3v10M3 8h10" />
					</svg>
					<slot name="upload">{{ t('background.upload') }}</slot>
				</label>
			</section>
		</template>
	</div>
</template>

<script setup lang="ts">
	import type { LocalVideoTrack } from 'livekit-client';
	import { computed, useId, watch } from 'vue';

	import LoadingDots from '#/components/icons/LoadingDots.vue';
	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import {
		BACKGROUND_EFFECT_GROUP,
		BACKGROUND_EFFECT_MODE,
		DEFAULT_BLUR_RADIUS,
		LIGHT_BLUR_RADIUS,
		useBackgroundEffect,
		type BackgroundEffect,
		type BackgroundEffectGroup,
		type BackgroundEffectProcessorOptions,
	} from '#/composables/useBackgroundEffect.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface BackgroundImage {
		readonly url: string;
		readonly label: string;
		readonly thumbnailUrl?: string;
	}

	export interface BackgroundEffectSelectProps extends LkStyleProps {
		track?: LocalVideoTrack;
		images?: readonly BackgroundImage[];
		/** The radius of the strong blur, in pixels. */
		blurRadius?: number;
		/** The radius of the light blur, in pixels. */
		lightBlurRadius?: number;
		processorOptions?: BackgroundEffectProcessorOptions;
		/**
		 * Compiles the effect on a worker thread before the first effect starts, so that the page
		 * does not freeze. Default: `true`.
		 */
		warmUp?: boolean;
		allowUpload?: boolean;
	}

	export interface BackgroundEffectGroupHeadingSlotProps {
		group: BackgroundEffectGroup;
		label: string;
	}

	export interface BackgroundEffectOptionSlotProps {
		effect: BackgroundEffect;
		label: string;
		active: boolean;
		/** The effect is chosen, and is being prepared or applied. */
		pending: boolean;
		select: () => void;
	}

	const BLUR_LEVEL = {
		LIGHT: 'light',
		STRONG: 'strong',
	} as const;

	const GROUP = BACKGROUND_EFFECT_GROUP;

	interface BackgroundEffectOption {
		readonly key: string;
		readonly label: string;
		readonly effect: BackgroundEffect;
		readonly thumbnail?: string;
		readonly blur?: (typeof BLUR_LEVEL)[keyof typeof BLUR_LEVEL];
	}

	interface BackgroundEffectOptionGroup {
		readonly key: BackgroundEffectGroup;
		readonly label: string;
		readonly options: readonly BackgroundEffectOption[];
	}

	const props = withDefaults(defineProps<BackgroundEffectSelectProps>(), {
		track: undefined,
		images: () => [],
		blurRadius: DEFAULT_BLUR_RADIUS,
		lightBlurRadius: LIGHT_BLUR_RADIUS,
		processorOptions: undefined,
		warmUp: true,
		allowUpload: true,
	});

	const emits = defineEmits<{
		error: [error: Error];
		upload: [file: File];
	}>();

	const effect = defineModel<BackgroundEffect>('effect', {
		default: () => ({ mode: BACKGROUND_EFFECT_MODE.NONE }),
	});

	defineSlots<{
		heading?: () => unknown;
		unsupported?: () => unknown;
		'group-heading'?: (props: BackgroundEffectGroupHeadingSlotProps) => unknown;
		option?: (props: BackgroundEffectOptionSlotProps) => unknown;
		upload?: () => unknown;
	}>();

	const { t } = useMessages();
	const { isSupported, isPending, error, prepare } = useBackgroundEffect({
		track: () => props.track,
		effect,
		blurRadius: props.blurRadius,
		processorOptions: props.processorOptions,
		warmUp: props.warmUp,
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-background-effect-select']);
	const id = useId();

	const groups = computed<BackgroundEffectOptionGroup[]>(() => {
		const images = props.images.map<BackgroundEffectOption>((image) => ({
			key: `image:${image.url}`,
			label: image.label,
			effect: { mode: BACKGROUND_EFFECT_MODE.IMAGE, imageUrl: image.url },
			thumbnail: image.thumbnailUrl ?? image.url,
		}));
		const imageOptions = [...images, ...customOption(props.images)];
		const result: BackgroundEffectOptionGroup[] = [
			{
				key: GROUP.BLUR,
				label: t('background.blurGroup'),
				options: [
					{
						key: 'none',
						label: t('background.none'),
						effect: { mode: BACKGROUND_EFFECT_MODE.NONE },
					},
					{
						key: 'blur-light',
						label: t('background.slightBlur'),
						effect: { mode: BACKGROUND_EFFECT_MODE.BLUR, radius: props.lightBlurRadius },
						blur: BLUR_LEVEL.LIGHT,
					},
					{
						key: 'blur-strong',
						label: t('background.blur'),
						effect: { mode: BACKGROUND_EFFECT_MODE.BLUR, radius: props.blurRadius },
						blur: BLUR_LEVEL.STRONG,
					},
				],
			},
		];

		// The images group shows when there are images to pick, or an upload to add one.
		if (imageOptions.length > 0 || props.allowUpload) {
			result.push({
				key: GROUP.IMAGES,
				label: t('background.imagesGroup'),
				options: imageOptions,
			});
		}

		return result;
	});

	let uploadedUrl: string | undefined;

	function customOption(images: readonly BackgroundImage[]): BackgroundEffectOption[] {
		const current = effect.value;

		if (
			current.mode !== BACKGROUND_EFFECT_MODE.IMAGE ||
			images.some((image) => image.url === current.imageUrl)
		) {
			return [];
		}

		return [
			{
				key: 'custom',
				label: t('background.yourImage'),
				effect: current,
				thumbnail: current.imageUrl,
			},
		];
	}

	function onUpload(event: Event): void {
		const input = event.target;

		if (!(input instanceof HTMLInputElement)) {
			return;
		}

		const file = input.files?.[0];
		input.value = '';

		if (file === undefined) {
			return;
		}

		if (uploadedUrl !== undefined) {
			URL.revokeObjectURL(uploadedUrl);
		}

		uploadedUrl = URL.createObjectURL(file);
		effect.value = { mode: BACKGROUND_EFFECT_MODE.IMAGE, imageUrl: uploadedUrl };
		emits('upload', file);
	}

	function isActive(candidate: BackgroundEffect): boolean {
		const current = effect.value;

		if (candidate.mode === BACKGROUND_EFFECT_MODE.IMAGE) {
			return (
				current.mode === BACKGROUND_EFFECT_MODE.IMAGE && current.imageUrl === candidate.imageUrl
			);
		}

		if (candidate.mode === BACKGROUND_EFFECT_MODE.BLUR) {
			// A blur without a radius is the strong blur, the default of the composable.
			return (
				current.mode === BACKGROUND_EFFECT_MODE.BLUR &&
				(current.radius ?? props.blurRadius) === (candidate.radius ?? props.blurRadius)
			);
		}

		return current.mode === candidate.mode;
	}

	/**
	 * The pointer or the focus is on the menu, so the user is likely to pick an effect. The effect
	 * compiles on a worker thread now, and the first click does not have to wait for it.
	 */
	function prepareOnIntent(): void {
		if (props.track !== undefined) {
			prepare().catch(() => undefined);
		}
	}

	function select(next: BackgroundEffect): void {
		if (!isActive(next)) {
			effect.value = next;
		}
	}

	watch(error, (failure) => {
		if (failure !== undefined) {
			emits('error', failure);
		}
	});
</script>
