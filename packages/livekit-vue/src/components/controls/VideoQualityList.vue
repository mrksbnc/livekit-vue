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
	import {
		RECEIVE_QUALITY,
		SEND_RESOLUTION,
		VIDEO_QUALITY_KIND,
		type ReceiveQuality,
		type SendResolution,
		type VideoQualityKind,
	} from '@/composables/useVideoQuality';

	interface VideoQualityListProps extends LkStyleProps {
		kind: VideoQualityKind;
		receive?: ReceiveQuality;
		send?: SendResolution;
		disabled?: boolean;
	}

	interface VideoQualityItem {
		readonly value: ReceiveQuality | SendResolution;
		readonly label: string;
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

	const props = withDefaults(defineProps<VideoQualityListProps>(), {
		receive: 'auto',
		send: 'auto',
	});

	// The active item emits too, so that a failed choice can be tried again.
	const emits = defineEmits<{
		'update:receive': [quality: ReceiveQuality];
		'update:send': [resolution: SendResolution];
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

	const styleAttrs = useStyleAttrs(props, () => [
		'lk-list',
		'lk-media-device-select',
		'lk-video-quality-select',
	]);

	const isSend = computed<boolean>(() => props.kind === VIDEO_QUALITY_KIND.SEND);

	const options = computed<readonly VideoQualityItem[]>(() => {
		return isSend.value
			? SEND_OPTIONS.map(({ value, label }) => ({
					value,
					label,
					select: () => {
						emits('update:send', value);
					},
				}))
			: RECEIVE_OPTIONS.map(({ value, label }) => ({
					value,
					label,
					select: () => {
						emits('update:receive', value);
					},
				}));
	});

	const activeValue = computed<ReceiveQuality | SendResolution>(() => {
		if (isSend.value) {
			return props.send;
		}

		return props.receive === RECEIVE_QUALITY.HIGH ? RECEIVE_QUALITY.AUTO : props.receive;
	});
</script>
