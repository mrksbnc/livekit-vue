<template>
	<span
		v-bind="styleAttrs"
		:data-lk-participant-name="info?.name"
		>{{ name }}<slot
	/></span>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '@/components/style';
	import { useParticipantInfo } from '@/composables/useParticipantInfo';

	export interface ParticipantNameProps extends LkStyleProps {
		participant?: Participant;
	}

	const props = defineProps<ParticipantNameProps>();

	defineSlots<{ default?: () => unknown }>();

	const { info } = useParticipantInfo({
		get participant() {
			return props.participant;
		},
	});
	const styleAttrs = useStyleAttrs(props, () => ['lk-participant-name']);

	const name = computed<string>(() => {
		const participantName = info.value?.name;

		if (participantName !== undefined && participantName !== '') {
			return participantName;
		}

		return info.value?.identity ?? '';
	});
</script>
