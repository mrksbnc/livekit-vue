<template>
	<div
		v-bind="styleAttrs"
		:data-lk-pending="isPending"
	>
		<div
			v-if="!unstyled"
			class="lk-device-menu-heading"
		>
			<slot name="heading">Background</slot>
		</div>
		<p
			v-if="!isSupported"
			class="lk-background-effect-unsupported"
		>
			<slot name="unsupported">This browser can't apply background effects.</slot>
		</p>
		<ul
			v-else
			role="listbox"
			aria-label="Background effect"
			:class="unstyled ? undefined : 'lk-background-effect-options'"
		>
			<li
				v-for="option in options"
				:key="option.key"
				role="option"
				:aria-selected="isActive(option.effect)"
				:data-lk-active="isActive(option.effect)"
			>
				<slot
					name="option"
					:effect="option.effect"
					:label="option.label"
					:active="isActive(option.effect)"
					:select="() => select(option.effect)"
				>
					<button
						type="button"
						:class="unstyled ? undefined : 'lk-background-effect-option'"
						:data-lk-mode="option.effect.mode"
						:title="option.label"
						:aria-label="option.label"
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
							<g opacity=".45">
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
					</button>
				</slot>
			</li>
		</ul>
		<label
			v-if="isSupported && allowUpload"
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
			<slot name="upload">Upload image</slot>
		</label>
	</div>
</template>

<script setup lang="ts">
	import type { LocalVideoTrack } from 'livekit-client';
	import { computed, watch } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import {
		BACKGROUND_EFFECT_MODE,
		useBackgroundEffect,
		type BackgroundEffect,
		type BackgroundEffectProcessorOptions,
	} from '@/composables/useBackgroundEffect';

	export interface BackgroundImage {
		readonly url: string;
		readonly label: string;
		readonly thumbnailUrl?: string;
	}

	export interface BackgroundEffectSelectProps extends LkStyleProps {
		track?: LocalVideoTrack;
		images?: readonly BackgroundImage[];
		blurRadius?: number;
		processorOptions?: BackgroundEffectProcessorOptions;
		allowUpload?: boolean;
	}

	export interface BackgroundEffectOptionSlotProps {
		effect: BackgroundEffect;
		label: string;
		active: boolean;
		select: () => void;
	}

	interface BackgroundEffectOption {
		readonly key: string;
		readonly label: string;
		readonly effect: BackgroundEffect;
		readonly thumbnail?: string;
	}

	const props = withDefaults(defineProps<BackgroundEffectSelectProps>(), {
		track: undefined,
		images: () => [],
		blurRadius: undefined,
		processorOptions: undefined,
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
		option?: (props: BackgroundEffectOptionSlotProps) => unknown;
		upload?: () => unknown;
	}>();

	const { isSupported, isPending, error } = useBackgroundEffect({
		track: () => props.track,
		effect,
		blurRadius: props.blurRadius,
		processorOptions: props.processorOptions,
	});

	const styleAttrs = useStyleAttrs(props, () => ['lk-background-effect-select']);

	const options = computed<BackgroundEffectOption[]>(() => {
		const images = props.images.map<BackgroundEffectOption>((image) => ({
			key: `image:${image.url}`,
			label: image.label,
			effect: { mode: BACKGROUND_EFFECT_MODE.IMAGE, imageUrl: image.url },
			thumbnail: image.thumbnailUrl ?? image.url,
		}));

		return [
			{ key: 'none', label: 'No effect', effect: { mode: BACKGROUND_EFFECT_MODE.NONE } },
			{ key: 'blur', label: 'Blur', effect: { mode: BACKGROUND_EFFECT_MODE.BLUR } },
			...images,
			...customOption(props.images),
		];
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

		return [{ key: 'custom', label: 'Your image', effect: current, thumbnail: current.imageUrl }];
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

		return current.mode === candidate.mode;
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
