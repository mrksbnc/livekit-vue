<template>
	<div class="team-chat">
		<ol
			ref="list"
			class="team-chat-messages"
			aria-live="polite"
		>
			<li
				v-for="entry in messages"
				:key="entry.id"
				class="team-chat-message"
			>
				<div class="team-chat-meta">
					<span class="team-chat-author">{{ entry.author }}</span>
					<span v-if="entry.origin === 'call'">in the call</span>
					<time :datetime="new Date(entry.timestamp).toISOString()">
						{{ new Date(entry.timestamp).toLocaleTimeString([], { timeStyle: 'short' }) }}
					</time>
				</div>
				<p class="team-chat-text">{{ entry.message }}</p>
			</li>
			<li
				v-if="messages.length === 0"
				class="team-chat-empty"
			>
				No messages yet. Write one here, or in the chat of the call.
			</li>
		</ol>

		<form
			class="team-chat-form"
			@submit.prevent="send"
		>
			<input
				v-model="author"
				class="lk-form-control team-chat-name"
				aria-label="Your name"
				placeholder="Your name"
				maxlength="64"
			/>
			<input
				v-model="draft"
				class="lk-form-control team-chat-input"
				aria-label="Message"
				placeholder="Message the team"
				maxlength="500"
			/>
			<button
				class="lk-button"
				type="submit"
				:disabled="draft.trim() === '' || author.trim() === ''"
			>
				Send
			</button>
		</form>
	</div>
</template>

<script setup lang="ts">
	import { nextTick, ref, useTemplateRef, watch } from 'vue';

	import { useTeamChat } from '../lib/team-chat.ts';

	const AUTHOR_KEY = 'livekit-vue-example:team-chat-author';

	const props = defineProps<{ room: string }>();

	const { messages, post } = useTeamChat(props.room);
	const author = ref<string>(localStorage.getItem(AUTHOR_KEY) ?? 'Team');
	const draft = ref<string>('');
	const list = useTemplateRef<HTMLOListElement>('list');

	function send(): void {
		const message = draft.value.trim();
		const name = author.value.trim();

		if (message === '' || name === '') {
			return;
		}

		localStorage.setItem(AUTHOR_KEY, name);
		post(message, name, 'team');
		draft.value = '';
	}

	watch(
		() => messages.value.length,
		async () => {
			await nextTick();
			list.value?.scrollTo({ top: list.value.scrollHeight });
		},
		{ immediate: true },
	);
</script>

<style scoped>
	.team-chat {
		display: flex;
		flex: 1;
		flex-direction: column;
		min-block-size: 0;
	}

	.team-chat-messages {
		display: flex;
		flex: 1;
		flex-direction: column;
		gap: 1rem;
		margin: 0;
		padding: 1.5rem;
		overflow-y: auto;
		list-style: none;
	}

	.team-chat-meta {
		display: flex;
		gap: 0.5rem;
		align-items: baseline;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-fg-subtle);
	}

	.team-chat-author {
		font-weight: 600;
		color: var(--vlk-fg);
	}

	.team-chat-text {
		margin: 0.25rem 0 0;
		font-size: var(--vlk-font-size);
		line-height: 1.5;
		overflow-wrap: anywhere;
	}

	.team-chat-empty {
		font-size: var(--vlk-font-size);
		color: var(--vlk-fg-muted);
	}

	.team-chat-form {
		display: flex;
		gap: 0.5rem;
		padding: 1rem 1.5rem;
		border-block-start: 1px solid var(--vlk-border-color);
	}

	.team-chat-name {
		inline-size: 10rem;
	}

	.team-chat-input {
		flex: 1;
		min-inline-size: 0;
	}

	@media (width <= 480px) {
		.team-chat-form {
			flex-wrap: wrap;
			padding-inline: 1rem;
		}

		.team-chat-name {
			inline-size: 100%;
		}
	}
</style>
