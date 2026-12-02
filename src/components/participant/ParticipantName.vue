<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useParticipantInfo } from '@/composables/useParticipantInfo';

	export type ParticipantNameProps = LkStyleProps & {
		/** The participant to name. Defaults to the participant from the context. */
		participant?: Participant;
	};

	const props = defineProps<ParticipantNameProps>();

	defineSlots<{ default?: () => unknown }>();

	const { info } = useParticipantInfo({ participant: props.participant });
	const name = computed<string>(() => info.value?.name || info.value?.identity || '');
	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-name']);
</script>

<template>
	<span
		v-bind="styleAttrs"
		:data-lk-participant-name="info?.name"
		>{{ name }}<slot
	/></span>
</template>
