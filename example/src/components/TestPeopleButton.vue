<template>
	<span
		v-if="error !== undefined"
		class="test-people-error"
		role="alert"
		:title="error"
	>
		Could not add everyone
	</span>
	<button
		class="lk-button"
		type="button"
		:disabled="busy || count >= MAX_TEST_PARTICIPANTS"
		@click="add"
	>
		{{ addLabel }}
	</button>
	<button
		v-if="count > 0"
		class="lk-button"
		type="button"
		@click="clear"
	>
		Remove {{ count }} test people
	</button>
</template>

<script setup lang="ts">
	import { computed } from 'vue';

	import {
		MAX_TEST_PARTICIPANTS,
		TEST_PARTICIPANT_STEP,
		useTestParticipants,
	} from '../lib/test-participants.ts';

	const props = defineProps<{ room: string }>();

	const { count, busy, error, add, clear } = useTestParticipants(props.room);

	const addLabel = computed<string>(() => {
		if (busy.value) {
			return 'Adding…';
		}

		if (count.value >= MAX_TEST_PARTICIPANTS) {
			return `${MAX_TEST_PARTICIPANTS} test people`;
		}

		return count.value === 0
			? `Add ${TEST_PARTICIPANT_STEP} test people`
			: `Add ${Math.min(TEST_PARTICIPANT_STEP, MAX_TEST_PARTICIPANTS - count.value)} more`;
	});
</script>

<style scoped>
	.test-people-error {
		color: var(--call-control-off-fg);
	}
</style>
