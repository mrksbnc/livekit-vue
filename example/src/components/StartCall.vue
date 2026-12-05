<template>
	<section class="start">
		<header class="start-header">
			<h1 class="start-title">{{ CALL_KINDS[kind].label }}</h1>
			<p class="start-description">{{ CALL_KINDS[kind].description }}</p>
		</header>

		<TokenBanner />

		<form
			class="start-form"
			@submit.prevent="start"
		>
			<label
				class="start-label"
				for="room-name"
			>
				Room name
			</label>
			<div class="start-row">
				<input
					id="room-name"
					v-model="roomName"
					class="lk-form-control start-input"
					type="text"
					autocomplete="off"
					spellcheck="false"
					maxlength="64"
				/>
				<button
					class="lk-button"
					type="button"
					@click="roomName = createRoomName()"
				>
					New name
				</button>
			</div>
			<p class="start-hint">
				LiveKit creates the room when the first person joins it. To join a room that is running,
				type its name.
			</p>
			<button
				class="lk-button lk-button--accent start-submit"
				type="submit"
				:disabled="toRoomName(roomName) === ''"
			>
				<CameraIcon v-if="kind === 'video'" />
				<MicIcon v-else />
				Start a call
			</button>
		</form>

		<ol class="start-steps">
			<li>
				<strong>Name the room.</strong>
				Everyone who opens the same name joins the same call.
			</li>
			<li>
				<strong>Check your devices.</strong>
				Pick a microphone{{ kind === 'video' ? ' and a camera' : '' }}, and try them before you
				join.
			</li>
			<li>
				<strong>Join.</strong>
				Copy the link of the room from the top bar to invite others.
			</li>
		</ol>
	</section>
</template>

<script setup lang="ts">
	import { ref } from 'vue';

	import { CameraIcon, MicIcon } from '@mrksbnc/livekit-vue';

	import { CALL_KINDS, createRoomName, toRoomName, type CallKind } from '../lib/calls.ts';
	import TokenBanner from './TokenBanner.vue';

	defineProps<{ kind: CallKind }>();

	const emits = defineEmits<{ start: [room: string] }>();

	const roomName = ref<string>(createRoomName());

	function start(): void {
		const room = toRoomName(roomName.value);

		if (room !== '') {
			emits('start', room);
		}
	}
</script>

<style scoped>
	.start {
		display: flex;
		flex-direction: column;
		gap: 2rem;
		inline-size: min(100%, 32rem);
		padding: 3rem 1.5rem;
		margin: auto;
	}

	.start-title {
		margin: 0;
		font-size: 1.5rem;
		font-weight: 600;
		letter-spacing: -0.01em;
	}

	.start-description {
		margin: 0.5rem 0 0;
		color: var(--vlk-fg-muted);
	}

	.start-form {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1.25rem;
		background-color: var(--vlk-bg-2);
		border: 1px solid var(--vlk-border-color);
		border-radius: 0.75rem;
	}

	.start-label {
		font-size: var(--vlk-font-size-sm);
		font-weight: 500;
		color: var(--vlk-fg-muted);
	}

	.start-row {
		display: flex;
		gap: 0.5rem;
	}

	.start-input {
		flex: 1;
		min-inline-size: 0;
		font-family: var(--vlk-font-mono);
	}

	.start-hint {
		margin: 0 0 0.5rem;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-fg-subtle);
	}

	.start-submit {
		align-self: flex-start;
	}

	.start-steps {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		padding-inline-start: 1.25rem;
		margin: 0;
		font-size: var(--vlk-font-size);
		color: var(--vlk-fg-muted);
	}

	.start-steps strong {
		font-weight: 500;
		color: var(--vlk-fg);
	}
</style>
