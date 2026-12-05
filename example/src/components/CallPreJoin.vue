<template>
	<CallHeader
		:kind="kind"
		:room="room"
	>
		<CopyLinkButton />
	</CallHeader>

	<TokenBanner class="prejoin-banner" />

	<div
		class="prejoin"
		:data-call-kind="kind"
	>
		<PreJoin
			:defaults="defaults"
			:persist-user-choices="kind === 'video'"
			:join-label="joining ? 'Joining…' : joinLabel"
			user-label="Your name"
			@submit="(choices: LocalUserChoices) => emits('join', choices)"
			@error="(cause: Error) => (deviceError = describeDeviceError(cause))"
		>
			<template #camera-menu="{ track }">
				<BackgroundEffectSelect
					v-model:effect="effect"
					:track="track"
					:images="BACKGROUND_IMAGES"
				/>
			</template>
		</PreJoin>

		<h1 class="prejoin-title">Ready to join {{ room }}?</h1>

		<div class="prejoin-people">
			<div
				v-if="participants.length > 0"
				class="prejoin-avatars"
			>
				<ParticipantAvatar
					v-for="name in participants.slice(0, 4)"
					:key="name"
					class="prejoin-avatar"
					:name="name"
				/>
			</div>
			<p class="prejoin-status">{{ peopleLabel }}</p>
		</div>

		<p
			v-if="error ?? deviceError"
			class="prejoin-error"
			role="alert"
		>
			{{ error ?? deviceError }}
		</p>
	</div>
</template>

<script setup lang="ts">
	import { computed, onMounted, ref } from 'vue';

	import { ParticipantAvatar, PreJoin, type LocalUserChoices } from '@mrksbnc/livekit-vue';
	import { BackgroundEffectSelect, type BackgroundEffect } from '@mrksbnc/livekit-vue/background';

	import { fetchParticipants } from '../lib/api.ts';
	import { BACKGROUND_IMAGES } from '../lib/backgrounds.ts';
	import type { CallKind } from '../lib/calls.ts';
	import { describeDeviceError } from '../lib/device-errors.ts';
	import CallHeader from './CallHeader.vue';
	import CopyLinkButton from './CopyLinkButton.vue';
	import TokenBanner from './TokenBanner.vue';

	const props = defineProps<{
		kind: CallKind;
		room: string;
		joining: boolean;
		error?: string;
		username: string;
	}>();

	const emits = defineEmits<{ join: [choices: LocalUserChoices] }>();

	const effect = defineModel<BackgroundEffect>('effect', { required: true });

	const participants = ref<string[]>([]);
	const deviceError = ref<string>();

	const defaults = computed<Partial<LocalUserChoices>>(() => {
		return { username: props.username, videoEnabled: props.kind === 'video' };
	});

	const joinLabel = computed<string>(() => {
		return participants.value.length > 0 ? 'Join the call' : 'Start the call';
	});

	const peopleLabel = computed<string>(() => {
		const [first, second] = participants.value;
		const count = participants.value.length;

		if (first === undefined) {
			return 'Nobody is in the room yet.';
		}

		if (count === 1) {
			return `${first} is in the call.`;
		}

		if (count === 2) {
			return `${first} and ${second} are in the call.`;
		}

		return `${first} and ${count - 1} others are in the call.`;
	});

	onMounted(() => {
		fetchParticipants(props.room)
			.then((names) => (participants.value = names))
			.catch(() => (participants.value = []));
	});
</script>

<style scoped>
	/*
	 * PreJoin renders a video preview, the device buttons and a form. With `display: contents` on
	 * its root, those three become items of this grid, next to the heading of the page.
	 */
	.prejoin {
		display: grid;
		grid-template-areas:
			'video .'
			'video title'
			'video people'
			'video form'
			'video error'
			'video .'
			'controls .';
		grid-template-rows: 1fr repeat(4, auto) 1fr auto;
		grid-template-columns: minmax(0, 35rem) minmax(16rem, 20rem);
		gap: 1rem 3rem;
		justify-content: center;
		padding: 2rem 1.5rem;
		margin-block: auto;
	}

	.prejoin-banner {
		inline-size: min(100% - 3rem, 58rem);
		margin: 1.5rem auto 0;
	}

	.prejoin :deep(.lk-prejoin) {
		display: contents;
	}

	.prejoin :deep(.lk-video-container) {
		grid-area: video;
		align-self: center;
		border-radius: 0.75rem;
	}

	.prejoin :deep(.lk-button-group-container) {
		grid-area: controls;
		justify-content: center;
	}

	.prejoin :deep(.lk-button-group-container > .lk-button-group) {
		inline-size: auto;
	}

	.prejoin :deep(.lk-username-container) {
		grid-area: form;
	}

	/* An audio call has no camera, so its pre-join page drops the preview and the camera button. */
	.prejoin[data-call-kind='audio'] {
		grid-template-areas: 'title' 'people' 'controls' 'form' 'error';
		grid-template-rows: none;
		grid-template-columns: minmax(0, 22rem);
		gap: 1.5rem;
	}

	.prejoin[data-call-kind='audio'] :deep(.lk-video-container),
	.prejoin[data-call-kind='audio'] :deep(.lk-button-group[data-lk-kind='video']) {
		display: none;
	}

	.prejoin-title {
		grid-area: title;
		margin: 0;
		font-size: 1.25rem;
		font-weight: 600;
		text-align: center;
		overflow-wrap: anywhere;
	}

	.prejoin-people {
		display: flex;
		flex-direction: column;
		grid-area: people;
		gap: 0.75rem;
		align-items: center;
	}

	.prejoin-avatars {
		display: flex;
	}

	.prejoin-avatar {
		inline-size: 2rem;
		block-size: 2rem;
		font-size: 0.75rem;
		outline: 2px solid var(--vlk-bg);
	}

	.prejoin-avatar + .prejoin-avatar {
		margin-inline-start: -0.5rem;
	}

	.prejoin-status {
		margin: 0;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-fg-muted);
		text-align: center;
	}

	.prejoin-error {
		grid-area: error;
		margin: 0;
		font-size: var(--vlk-font-size-sm);
		color: var(--vlk-danger-bg);
		text-align: center;
	}

	@media (width <= 900px) {
		.prejoin {
			grid-template-areas: 'video' 'controls' 'title' 'people' 'form' 'error';
			grid-template-rows: none;
			grid-template-columns: minmax(0, 32rem);
			gap: 1rem;
		}
	}
</style>
