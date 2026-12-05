<template>
	<header class="team-chat-header">
		<nav
			class="team-chat-path"
			aria-label="Breadcrumb"
		>
			<RouterLink
				class="team-chat-home"
				to="/team-chat"
				aria-label="Team chat"
			>
				<ChatIcon />
			</RouterLink>
			<template v-if="room !== undefined">
				<ChevronIcon class="team-chat-chevron" />
				<span class="team-chat-room">{{ room }}</span>
			</template>
		</nav>
	</header>

	<section
		v-if="room === undefined"
		class="team-chat-pick"
	>
		<h1 class="team-chat-title">Team chat</h1>
		<p class="team-chat-lead">
			A stand-in for a chat outside the call, such as a Slack channel. Its messages show in the chat
			of the call, and what people type in the call shows here. Open it next to a call in the same
			browser.
		</p>
		<form
			class="team-chat-row"
			@submit.prevent="open"
		>
			<input
				v-model="roomInput"
				class="lk-form-control"
				aria-label="Room"
				placeholder="Room name"
			/>
			<button
				class="lk-button"
				type="submit"
				:disabled="toRoomName(roomInput) === ''"
			>
				Open
			</button>
		</form>
		<div
			v-if="recentRooms.length > 0"
			class="team-chat-recent"
		>
			<RouterLink
				v-for="recent in recentRooms"
				:key="`${recent.kind}/${recent.name}`"
				class="lk-button"
				:to="`/team-chat/${recent.name}`"
			>
				{{ recent.name }}
			</RouterLink>
		</div>
	</section>

	<TeamChatRoom
		v-else
		:room="room"
	/>
</template>

<script setup lang="ts">
	import { ref } from 'vue';
	import { useRouter } from 'vue-router';

	import { ChatIcon, ChevronIcon } from '@mrksbnc/livekit-vue';

	import TeamChatRoom from '../components/TeamChatRoom.vue';
	import { toRoomName, useRecentRooms } from '../lib/calls.ts';

	defineProps<{ room?: string }>();

	const router = useRouter();
	const { recentRooms } = useRecentRooms();
	const roomInput = ref<string>('');

	function open(): void {
		const name = toRoomName(roomInput.value);

		if (name !== '') {
			router.push(`/team-chat/${name}`).catch(() => undefined);
		}
	}
</script>

<style scoped>
	.team-chat-header {
		display: flex;
		align-items: center;
		min-block-size: 3.5rem;
		padding-inline: 1rem;
		border-block-end: 1px solid var(--vlk-border-color);
	}

	.team-chat-path {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		min-inline-size: 0;
		font-size: var(--vlk-font-size);
		font-weight: 600;
	}

	.team-chat-home {
		display: grid;
		place-items: center;
		color: var(--vlk-fg-muted);
	}

	.team-chat-home:hover {
		color: var(--vlk-fg);
	}

	.team-chat-home svg {
		inline-size: var(--vlk-icon-size);
		block-size: var(--vlk-icon-size);
	}

	.team-chat-chevron {
		flex: none;
		inline-size: 0.75rem;
		block-size: 0.75rem;
		color: var(--vlk-fg-subtle);
	}

	.team-chat-room {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.team-chat-pick {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		inline-size: min(100%, 32rem);
		margin: 4rem auto;
		padding-inline: 1.5rem;
	}

	.team-chat-title {
		margin: 0;
		font-size: 1.25rem;
		font-weight: 600;
	}

	.team-chat-lead {
		margin: 0;
		font-size: var(--vlk-font-size);
		line-height: 1.5;
		color: var(--vlk-fg-muted);
	}

	.team-chat-row,
	.team-chat-recent {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}

	.team-chat-row .lk-form-control {
		flex: 1;
	}

	.team-chat-recent .lk-button {
		text-decoration: none;
	}
</style>
