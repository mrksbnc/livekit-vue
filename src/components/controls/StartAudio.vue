<script setup lang="ts">
	import type { Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useStartAudio } from '@/composables/useStartAudio';

	export type StartAudioProps = LkStyleProps & {
		/** The button text. */
		label?: string;
		/** The room to start. Defaults to the room from the context. */
		room?: Room;
	};

	const props = withDefaults(defineProps<StartAudioProps>(), {
		label: 'Allow Audio',
		room: undefined,
	});

	defineSlots<{ default?: () => unknown }>();

	const { canPlayAudio, onClick } = useStartAudio({ room: props.room });
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-start-audio-button']);
</script>

<template>
	<button
		v-if="!canPlayAudio"
		type="button"
		v-bind="styleAttrs"
		@click="onClick"
	>
		<slot>{{ label }}</slot>
	</button>
</template>
