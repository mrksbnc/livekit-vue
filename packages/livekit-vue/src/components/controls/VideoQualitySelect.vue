<template>
	<VideoQualityList
		:kind="kind"
		:receive="receiveQuality"
		:send="sendResolution"
		:disabled="kind === VIDEO_QUALITY_KIND.SEND && !isCameraEnabled"
		:size="size"
		:unstyled="unstyled"
		@update:receive="setReceiveQuality"
		@update:send="send"
	>
		<template
			v-if="slots.default !== undefined"
			#default="option"
		>
			<slot v-bind="option" />
		</template>
	</VideoQualityList>
</template>

<script setup lang="ts">
	import type { LkStyleProps } from '#/components/style.ts';
	import { useLocalParticipant } from '#/composables/useLocalParticipant.ts';
	import {
		useVideoQuality,
		VIDEO_QUALITY_KIND,
		type ReceiveQuality,
		type SendResolution,
		type VideoQualityKind,
	} from '#/composables/useVideoQuality.ts';

	import VideoQualityList from './VideoQualityList.vue';

	export interface VideoQualitySelectProps extends LkStyleProps {
		kind?: VideoQualityKind;
	}

	export interface VideoQualityOption {
		readonly value: ReceiveQuality | SendResolution;
		readonly label: string;
	}

	withDefaults(defineProps<VideoQualitySelectProps>(), {
		kind: VIDEO_QUALITY_KIND.RECEIVE,
	});

	const emits = defineEmits<{
		error: [error: Error];
	}>();

	const slots = defineSlots<{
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

	function send(resolution: SendResolution): void {
		setSendResolution(resolution).catch((error: unknown) => {
			emits('error', error instanceof Error ? error : new Error(String(error)));
		});
	}
</script>
