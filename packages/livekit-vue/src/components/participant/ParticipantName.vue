<template>
	<span
		v-bind="styleAttrs"
		:data-lk-participant-name="info?.name"
		><slot name="before" />{{ name }}<slot
	/></span>
</template>

<script setup lang="ts">
	import type { Participant } from 'livekit-client';
	import { computed } from 'vue';

	import { useStyleAttrs, type LkStyleProps } from '#/components/style.ts';
	import { useParticipantInfo } from '#/composables/useParticipantInfo.ts';

	export interface ParticipantNameProps extends LkStyleProps {
		participant?: Participant;
	}

	const props = defineProps<ParticipantNameProps>();

	defineSlots<{
		/** Text after the name. */
		default?: () => unknown;
		/** Text before the name, for a language that puts it there. */
		before?: () => unknown;
	}>();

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
