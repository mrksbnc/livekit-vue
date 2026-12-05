<template>
	<button
		v-if="!canPlayAudio"
		type="button"
		v-bind="styleAttrs"
		@click="onClick"
	>
		<slot>{{ label ?? t('control.allowAudio') }}</slot>
	</button>
</template>

<script setup lang="ts">
	import type { Room } from 'livekit-client';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useStartAudio } from '#/composables/useStartAudio.ts';
	import { useMessages } from '#/context/messages.context.ts';

	export interface StartAudioProps extends LkStyleProps {
		label?: string;
		room?: Room;
	}

	const props = withDefaults(defineProps<StartAudioProps>(), {
		label: undefined,
		room: undefined,
	});

	defineSlots<{ default?: () => unknown }>();

	const { canPlayAudio, onClick } = useStartAudio({ room: props.room });
	const styleAttrs = useStyleAttrs(props, () => ['lk-button', 'lk-start-audio-button']);
	const { t } = useMessages();
</script>
