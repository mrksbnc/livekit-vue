<template>
	<section class="agent-stage">
		<header class="agent-stage-header">
			<span>{{ name ?? identity ?? 'Waiting for an agent…' }}</span>
			<span class="agent-stage-state">{{ state }}</span>
		</header>

		<BarVisualizer
			class="agent-stage-visualizer"
			:state="state"
			:track-ref="microphoneTrack"
			:bar-count="7"
		/>
		<p
			v-if="failureReasons !== null"
			class="demo-error"
			role="alert"
		>
			{{ failureReasons.join(' ') }}
		</p>

		<ol
			ref="messageList"
			class="agent-stage-messages"
			aria-live="polite"
		>
			<li
				v-for="message in messages"
				:key="message.id"
				class="agent-stage-message"
				:data-local="message.from?.isLocal === true"
			>
				<span class="agent-stage-sender">{{ senderLabel(message) }}</span>
				<span>{{ message.message }}</span>
			</li>
		</ol>

		<form
			class="agent-stage-form"
			@submit.prevent="sendDraft"
		>
			<input
				v-model="draft"
				class="lk-form-control"
				placeholder="Message the agent"
				aria-label="Message"
				:disabled="isSending"
			/>
			<button
				type="submit"
				class="lk-button"
				:disabled="isSending || draft.trim() === ''"
			>
				Send
			</button>
		</form>

		<footer class="agent-stage-controls">
			<TrackToggle :source="Track.Source.Microphone">Microphone</TrackToggle>
			<button
				type="button"
				class="lk-button lk-disconnect-button"
				@click="emits('end')"
			>
				End session
			</button>
		</footer>

		<RoomAudioRenderer />
	</section>
</template>

<script setup lang="ts">
	import type { ReceivedMessage } from '@livekit/components-core';
	import { Track } from 'livekit-client';
	import { nextTick, ref, useTemplateRef, watch } from 'vue';

	import {
		BarVisualizer,
		RoomAudioRenderer,
		TrackToggle,
		useAgent,
		useSessionMessages,
	} from '@mrksbnc/livekit-vue';

	const emits = defineEmits<{ end: [] }>();

	const { state, name, identity, microphoneTrack, failureReasons } = useAgent();
	const { messages, isSending, send } = useSessionMessages();

	const messageList = useTemplateRef<HTMLOListElement>('messageList');
	const draft = ref<string>('');

	function senderLabel(message: ReceivedMessage): string {
		if (message.from?.isLocal === true) {
			return 'You';
		}

		return message.from?.name || message.from?.identity || 'Agent';
	}

	function sendDraft(): void {
		const text = draft.value.trim();

		if (text === '') {
			return;
		}

		draft.value = '';
		send(text).catch(() => {
			draft.value = text;
		});
	}

	watch(
		() => messages.value.length,
		() => {
			nextTick(() => {
				const list = messageList.value;

				list?.scrollTo({ top: list.scrollHeight, behavior: 'smooth' });
			}).catch(() => undefined);
		},
	);
</script>

<style scoped>
	.agent-stage {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		width: 100%;
		height: 100%;
		max-width: 44rem;
		margin: 0 auto;
		padding: 1.5rem 1rem 1rem;
	}

	.agent-stage-header {
		display: flex;
		justify-content: space-between;
	}

	.agent-stage-state {
		color: var(--vlk-fg-muted);
		text-transform: capitalize;
	}

	.agent-stage-visualizer {
		align-self: center;
		width: 12rem;
		height: 6rem;
	}

	.agent-stage-messages {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 0.5rem;
		min-height: 0;
		margin: 0;
		padding: 0;
		overflow-y: auto;
		list-style: none;
	}

	.agent-stage-message {
		display: flex;
		flex-direction: column;
		max-width: 80%;
		padding: 0.5rem 0.75rem;
		border-radius: var(--vlk-radius);
		background: var(--vlk-bg-2);
	}

	.agent-stage-message[data-local='true'] {
		align-self: flex-end;
		background: var(--vlk-accent-bg);
		color: var(--vlk-accent-fg);
	}

	.agent-stage-sender {
		font-size: 0.75rem;
		opacity: 0.75;
	}

	.agent-stage-form,
	.agent-stage-controls {
		display: flex;
		gap: 0.5rem;
	}

	.agent-stage-form input {
		flex: 1;
	}

	.agent-stage-controls {
		justify-content: center;
	}
</style>
