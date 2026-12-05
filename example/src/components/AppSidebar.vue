<template>
	<aside class="sidebar">
		<div class="sidebar-brand">
			<span
				class="sidebar-mark"
				aria-hidden="true"
			/>
			<span>LiveKit Vue</span>
			<span class="sidebar-tag">Example</span>
		</div>

		<nav
			class="sidebar-section"
			aria-label="Calls"
		>
			<h2 class="sidebar-heading">Calls</h2>
			<RouterLink
				v-for="kind in kinds"
				:key="kind"
				class="sidebar-link"
				:to="`/${kind}`"
			>
				<CameraIcon v-if="kind === 'video'" />
				<MicIcon v-else />
				{{ CALL_KINDS[kind].label }}
			</RouterLink>
		</nav>

		<nav
			class="sidebar-section"
			aria-label="Examples"
		>
			<h2 class="sidebar-heading">Examples</h2>
			<RouterLink
				class="sidebar-link"
				to="/team-chat"
			>
				<ChatIcon />
				Team chat
			</RouterLink>
		</nav>

		<nav
			class="sidebar-section"
			aria-label="Recent rooms"
		>
			<h2 class="sidebar-heading">Recent rooms</h2>
			<RouterLink
				v-for="room in recentRooms"
				:key="`${room.kind}/${room.name}`"
				class="sidebar-link sidebar-link--room"
				:to="`/${room.kind}/${room.name}`"
			>
				<CameraIcon v-if="room.kind === 'video'" />
				<MicIcon v-else />
				<span class="sidebar-room-name">{{ room.name }}</span>
			</RouterLink>
			<p
				v-if="recentRooms.length === 0"
				class="sidebar-empty"
			>
				The rooms you join appear here.
			</p>
		</nav>

		<a
			class="sidebar-footer"
			href="https://github.com/mrksbnc/livekit-vue"
			target="_blank"
			rel="noreferrer"
		>
			@mrksbnc/livekit-vue
		</a>
	</aside>
</template>

<script setup lang="ts">
	import { CameraIcon, ChatIcon, MicIcon } from '@mrksbnc/livekit-vue';

	import { CALL_KINDS, useRecentRooms, type CallKind } from '../lib/calls.ts';

	const kinds: CallKind[] = ['video', 'audio'];
	const { recentRooms } = useRecentRooms();
</script>

<style scoped>
	.sidebar {
		display: flex;
		flex-direction: column;
		gap: 1.5rem;
		padding: 1rem 0.75rem;
		background-color: var(--vlk-bg-2);
		border-inline-end: 1px solid var(--vlk-border-color);
	}

	.sidebar-brand {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		padding-inline: 0.5rem;
		font-weight: 600;
	}

	.sidebar-mark {
		inline-size: 1rem;
		block-size: 1rem;
		background-color: var(--vlk-fg);
		border-radius: 0.25rem;
	}

	.sidebar-tag {
		margin-inline-start: auto;
		font-size: var(--vlk-font-size-sm);
		font-weight: 400;
		color: var(--vlk-fg-subtle);
	}

	.sidebar-section {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
	}

	.sidebar-heading {
		margin: 0 0 0.25rem;
		padding-inline: 0.5rem;
		font-size: 0.75rem;
		font-weight: 500;
		color: var(--vlk-fg-subtle);
	}

	.sidebar-link {
		display: flex;
		gap: 0.625rem;
		align-items: center;
		min-block-size: 2.25rem;
		padding-inline: 0.5rem;
		font-size: var(--vlk-font-size);
		color: var(--vlk-fg-muted);
		text-decoration: none;
		border-radius: var(--vlk-radius);
		transition:
			color var(--vlk-transition),
			background-color var(--vlk-transition);
	}

	.sidebar-link svg {
		flex: none;
		inline-size: var(--vlk-icon-size);
		block-size: var(--vlk-icon-size);
	}

	.sidebar-link:hover {
		color: var(--vlk-fg);
		background-color: var(--vlk-bg-3);
	}

	.sidebar-link.router-link-active:not(.sidebar-link--room),
	.sidebar-link--room.router-link-exact-active {
		color: var(--vlk-fg);
		background-color: var(--vlk-bg-4);
	}

	.sidebar-room-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.sidebar-empty {
		margin: 0;
		padding-inline: 0.5rem;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-fg-subtle);
	}

	.sidebar-footer {
		margin-block-start: auto;
		padding-inline: 0.5rem;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-fg-subtle);
		text-decoration: none;
	}

	.sidebar-footer:hover {
		color: var(--vlk-fg);
	}

	@media (width <= 720px) {
		.sidebar {
			flex-direction: row;
			gap: 0.5rem;
			align-items: center;
			padding-block: 0.5rem;
			overflow-x: auto;
			scrollbar-width: none;
			border-inline-end: 0;
			border-block-end: 1px solid var(--vlk-border-color);
		}

		.sidebar-brand,
		.sidebar-link {
			white-space: nowrap;
		}

		.sidebar-section {
			flex-direction: row;
		}

		.sidebar-tag,
		.sidebar-heading,
		.sidebar-footer,
		.sidebar-section[aria-label='Recent rooms'] {
			display: none;
		}
	}

	@media (width <= 480px) {
		.sidebar-brand {
			display: none;
		}
	}

	@media (width <= 360px) {
		.sidebar-link svg {
			display: none;
		}
	}
</style>
