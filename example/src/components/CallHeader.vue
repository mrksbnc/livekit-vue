<template>
	<header class="call-header">
		<nav
			class="call-header-path"
			aria-label="Breadcrumb"
		>
			<RouterLink
				class="call-header-kind"
				:to="`/${kind}`"
				:aria-label="CALL_KINDS[kind].label"
			>
				<CameraIcon v-if="kind === 'video'" />
				<MicIcon v-else />
			</RouterLink>
			<template v-if="room !== undefined">
				<ChevronIcon class="call-header-chevron" />
				<span class="call-header-name">{{ room }}</span>
			</template>
			<span
				v-else
				class="call-header-name call-header-label"
				>{{ CALL_KINDS[kind].label }}</span
			>
		</nav>
		<div class="call-header-end">
			<slot />
		</div>
	</header>
</template>

<script setup lang="ts">
	import { CameraIcon, ChevronIcon, MicIcon } from '@mrksbnc/livekit-vue';

	import { CALL_KINDS, type CallKind } from '../lib/calls.ts';

	/** Without a room, the header shows the kind of the call: `RoomHeader` shows the name. */
	defineProps<{ kind: CallKind; room?: string }>();
</script>

<style scoped>
	.call-header {
		display: flex;
		gap: 1rem;
		align-items: center;
		justify-content: space-between;
		min-block-size: 3.5rem;
		padding-inline: 1rem;
		border-block-end: 1px solid var(--vlk-border-color);
	}

	.call-header-path {
		display: flex;
		gap: 0.5rem;
		align-items: center;
		min-inline-size: 0;
		font-size: var(--vlk-font-size);
		font-weight: 600;
	}

	.call-header-kind {
		display: grid;
		place-items: center;
		color: var(--vlk-fg-muted);
	}

	.call-header-kind:hover {
		color: var(--vlk-fg);
	}

	.call-header-chevron {
		flex: none;
		inline-size: 0.75rem;
		block-size: 0.75rem;
		color: var(--vlk-fg-subtle);
	}

	.call-header-name {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}

	.call-header-end {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 0.75rem;
		align-items: center;
		justify-content: flex-end;
		margin-inline-start: auto;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-fg-muted);
	}

	@media (width <= 480px) {
		.call-header {
			gap: 0.5rem;
			padding: 0.5rem;
		}

		/* The navigation of the app shows the kind of the call already. */
		.call-header-path:has(.call-header-label) {
			display: none;
		}

		.call-header-end {
			--vlk-control-padding-x: 0.5rem;
			--vlk-font-size: 0.8125rem;

			gap: 0.375rem;
		}
	}
</style>
