<template>
	<button
		v-if="!canPlayAudio || !canPlayVideo"
		type="button"
		v-bind="styleAttrs"
		@click="onClick"
	>
		<slot
			:can-play-audio="canPlayAudio"
			:can-play-video="canPlayVideo"
			>{{ text }}</slot
		>
	</button>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useStartAudio } from '#/composables/useStartAudio.ts';
	import { useStartVideo } from '#/composables/useStartVideo.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface StartMediaButtonProps extends LkStyleProps {
		label?: string;
		room?: Room;
	}

	const props = withDefaults(defineProps<StartMediaButtonProps>(), {
		label: undefined,
		room: undefined,
	});

	defineSlots<{ default?: (props: { canPlayAudio: boolean; canPlayVideo: boolean }) => unknown }>();

	const audio = useStartAudio({ room: props.room });
	const video = useStartVideo({ room: props.room });
	const canPlayAudio = audio.canPlayAudio;
	const canPlayVideo = video.canPlayVideo;
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-start-media-button']);
	const { t } = useMessages();

	const text = computed<string>(() => {
		return props.label ?? (canPlayAudio.value ? t('control.startVideo') : t('control.startAudio'));
	});

	// Both start in the click, which is the user gesture that the browser waits for. An audio
	// that can not start does not keep the video from starting.
	async function onClick(): Promise<void> {
		await Promise.all([audio.onClick(), video.onClick()]);
	}
</script>
