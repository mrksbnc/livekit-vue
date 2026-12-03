<template>
	<ul
		v-bind="styleAttrs"
		:aria-label="kind === VIDEO_QUALITY_KIND.SEND ? 'Send resolution' : 'Receive quality'"
	>
		<li
			v-for="option in options"
			:key="option.value"
			:data-lk-active="option.value === activeValue"
		>
			<slot
				:value="option.value"
				:label="option.label"
				:active="option.value === activeValue"
				:disabled="disabled"
				:select="option.select"
			>
				<button
					type="button"
					class="lk-button"
					:disabled="disabled"
					:aria-current="option.value === activeValue ? 'true' : undefined"
					@click="option.select()"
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

	interface VideoQualityItem extends VideoQualityOption {
		readonly select: () => void;
	}

	// `high` has no item, because it is the same as `auto`.
	const RECEIVE_OPTIONS = [
		{ value: RECEIVE_QUALITY.AUTO, label: 'Auto' },
		{ value: RECEIVE_QUALITY.MEDIUM, label: 'Medium' },
		{ value: RECEIVE_QUALITY.LOW, label: 'Low' },
	] as const;

	const SEND_OPTIONS = [
		{ value: SEND_RESOLUTION.AUTO, label: 'Auto' },
		{ value: SEND_RESOLUTION.FULL_HD, label: '1080p' },
		{ value: SEND_RESOLUTION.HD, label: '720p' },
		{ value: SEND_RESOLUTION.SD, label: '360p' },
	] as const;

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

	const options = computed<readonly VideoQualityItem[]>(() => {
		return isSend.value
			? SEND_OPTIONS.map(({ value, label }) => ({ value, label, select: () => send(value) }))
			: RECEIVE_OPTIONS.map(({ value, label }) => ({
					value,
					label,
					select: () => setReceiveQuality(value),
				}));
	});

	const activeValue = computed<ReceiveQuality | SendResolution>(() => {
		if (isSend.value) {
			return sendResolution.value;
		}

		return receiveQuality.value === RECEIVE_QUALITY.HIGH
			? RECEIVE_QUALITY.AUTO
			: receiveQuality.value;
	});

	const disabled = computed<boolean>(() => isSend.value && !isCameraEnabled.value);

	function send(resolution: SendResolution): void {
		setSendResolution(resolution).catch((error: unknown) => {
			emits('error', error instanceof Error ? error : new Error(String(error)));
		});
	}
</script>
