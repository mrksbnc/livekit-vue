<template>
	<ul
		v-bind="styleAttrs"
		role="listbox"
		:aria-label="kind === VIDEO_QUALITY_KIND.SEND ? 'Send resolution' : 'Receive quality'"
	>
		<li
			v-for="option in options"
			:key="option.value"
			role="option"
			:aria-selected="option.value === activeValue"
			:aria-disabled="disabled"
			:data-lk-active="option.value === activeValue"
		>
			<slot
				:value="option.value"
				:label="option.label"
				:active="option.value === activeValue"
				:disabled="disabled"
				:select="() => select(option.value)"
			>
				<button
					type="button"
					class="lk-button"
					:disabled="disabled"
					@click="select(option.value)"
				>
					{{ option.label }}
				</button>
			</slot>
		</li>
	</ul>
</template>

<script setup lang="ts">
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useLocalParticipant } from '@/composables/useLocalParticipant';
	import {
		RECEIVE_QUALITY,
		SEND_RESOLUTION,
		useVideoQuality,
		VIDEO_QUALITY_KIND,
		type ReceiveQuality,
		type SendResolution,
		type VideoQualityKind,
	} from '@/composables/useVideoQuality';

	export interface VideoQualitySelectProps extends LkStyleProps {
		kind?: VideoQualityKind;
	}

	export interface VideoQualityOption {
		readonly value: ReceiveQuality | SendResolution;
		readonly label: string;
	}

	const RECEIVE_OPTIONS: readonly VideoQualityOption[] = [
		{ value: RECEIVE_QUALITY.HIGH, label: 'High' },
		{ value: RECEIVE_QUALITY.MEDIUM, label: 'Medium' },
		{ value: RECEIVE_QUALITY.LOW, label: 'Low' },
	];

	const SEND_OPTIONS: readonly VideoQualityOption[] = [
		{ value: SEND_RESOLUTION.FULL_HD, label: '1080p' },
		{ value: SEND_RESOLUTION.HD, label: '720p' },
		{ value: SEND_RESOLUTION.SD, label: '360p' },
	];

	const props = withDefaults(defineProps<VideoQualitySelectProps>(), {
		kind: VIDEO_QUALITY_KIND.RECEIVE,
	});

	const emits = defineEmits<{
		error: [error: Error];
	}>();

	defineSlots<{
		default?: (props: {
			value: ReceiveQuality | SendResolution;
			label: string;
			active: boolean;
			disabled: boolean;
			select: () => void;
		}) => unknown;
	}>();

	const { receiveQuality, sendResolution, setReceiveQuality, setSendResolution } =
		useVideoQuality();
	const { isCameraEnabled } = useLocalParticipant();
	const styleAttrs = useStyleAttrs(props, () => [
		'lk-list',
		'lk-media-device-select',
		'lk-video-quality-select',
	]);

	const isSend = computed<boolean>(() => props.kind === VIDEO_QUALITY_KIND.SEND);

	const options = computed<readonly VideoQualityOption[]>(() => {
		return isSend.value ? SEND_OPTIONS : RECEIVE_OPTIONS;
	});

	const activeValue = computed<ReceiveQuality | SendResolution | undefined>(() => {
		return isSend.value ? sendResolution.value : receiveQuality.value;
	});

	const disabled = computed<boolean>(() => isSend.value && !isCameraEnabled.value);

	function isReceiveQuality(value: ReceiveQuality | SendResolution): value is ReceiveQuality {
		return Object.values(RECEIVE_QUALITY).some((quality) => quality === value);
	}

	function select(value: ReceiveQuality | SendResolution): void {
		if (isReceiveQuality(value)) {
			setReceiveQuality(value);

			return;
		}

		setSendResolution(value).catch((error: unknown) => {
			emits('error', error instanceof Error ? error : new Error(String(error)));
		});
	}
</script>
