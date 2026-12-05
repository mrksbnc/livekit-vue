<template>
	<StartCall
		v-if="room === undefined"
		:kind="kind"
		@start="(name: string) => router.push(`/${kind}/${name}`)"
	/>
	<CallRoom
		v-else-if="connection !== undefined && choices !== undefined"
		:kind="kind"
		:room="room"
		:connection="connection"
		v-model:effect="effect"
		:choices="choices"
		@leave="leave"
		@error="(message: string) => fail(message)"
	/>
	<CallPreJoin
		v-else
		:kind="kind"
		:room="room"
		:joining="joining"
		:error="error"
		v-model:effect="effect"
		:username="username"
		@join="join"
	/>
</template>

<script setup lang="ts">
	import { ref, shallowRef } from 'vue';
	import { useRouter } from 'vue-router';

	import type { LocalUserChoices } from '@mrksbnc/livekit-vue';
	import type { BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import CallPreJoin from '../components/CallPreJoin.vue';
	import CallRoom from '../components/CallRoom.vue';
	import StartCall from '../components/StartCall.vue';
	import { fetchConnectionDetails, type ConnectionDetails } from '../lib/api.ts';
	import { useRecentRooms, type CallKind } from '../lib/calls.ts';

	const USERNAME_KEY = 'livekit-vue-example:username';

	const props = defineProps<{ kind: CallKind; room?: string }>();

	const router = useRouter();
	const { addRecentRoom } = useRecentRooms();

	const connection = shallowRef<ConnectionDetails>();
	const choices = shallowRef<LocalUserChoices>();
	// The pre-join page and the call share the background, so the camera keeps it when you join.
	const effect = ref<BackgroundEffect>({ mode: 'none' });
	const joining = ref<boolean>(false);
	const error = ref<string>();
	const username = ref<string>(localStorage.getItem(USERNAME_KEY) ?? '');

	function fail(message: string): void {
		connection.value = undefined;
		error.value = message;
	}

	function join(values: LocalUserChoices): void {
		const room = props.room;

		if (room === undefined || joining.value) {
			return;
		}

		joining.value = true;
		error.value = undefined;
		username.value = values.username;
		localStorage.setItem(USERNAME_KEY, values.username);

		fetchConnectionDetails(room, values.username)
			.then((details) => {
				choices.value = values;
				connection.value = details;
				addRecentRoom({ name: room, kind: props.kind });
			})
			.catch((cause: unknown) => fail(cause instanceof Error ? cause.message : String(cause)))
			.finally(() => (joining.value = false));
	}

	function leave(): void {
		connection.value = undefined;
		router.push(`/${props.kind}`).catch(() => undefined);
	}
</script>
