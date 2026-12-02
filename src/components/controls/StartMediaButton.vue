<script setup lang="ts">
	import type { Room } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useStartAudio } from '@/composables/useStartAudio';
	import { useStartVideo } from '@/composables/useStartVideo';

	export type StartMediaButtonProps = LkStyleProps & {
		/** The button text. Defaults to "Start Audio" or "Start Video", whichever is blocked. */
		label?: string;
		/** The room to start. Defaults to the room from the context. */
		room?: Room;
	};

	const props = withDefaults(defineProps<StartMediaButtonProps>(), {
		label: undefined,
		room: undefined,
	});

	defineSlots<{ default?: (props: { canPlayAudio: boolean; canPlayVideo: boolean }) => unknown }>();

	const audio = useStartAudio({ room: props.room });
	const video = useStartVideo({ room: props.room });
	const canPlayAudio = audio.canPlayAudio;
	const canPlayVideo = video.canPlayVideo;

	const text = computed<string>(
		() => props.label ?? `Start ${canPlayAudio.value ? 'Video' : 'Audio'}`,
	);

	async function onClick(): Promise<void> {
		await audio.onClick();
		await video.onClick();
	}

	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-start-media-button']);
</script>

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
