export const INSTALL_SNIPPET = 'pnpm add @mrksbnc/livekit-vue livekit-client';

export const STYLES_SNIPPET = `import { createApp } from 'vue';

import '@mrksbnc/livekit-vue/styles.css';

import App from './App.vue';

createApp(App).mount('#app');`;

export const JOIN_SNIPPET = `<template>
	<LiveKitRoom
		class="room"
		:server-url="serverUrl"
		:token="token"
		:audio="true"
		:video="true"
	>
		<VideoConference />
	</LiveKitRoom>
</template>

<script setup lang="ts">
	import { LiveKitRoom, VideoConference } from '@mrksbnc/livekit-vue';

	const serverUrl = 'wss://your-project.livekit.cloud';
	const token = 'your-participant-token';
</script>

<style scoped>
	.room {
		height: 100dvh;
	}
</style>`;

export const STAGE_SNIPPET = `<template>
	<GridLayout :tracks="trackReferences" />
	<ControlBar :controls="{ chat: false }" />
	<RoomAudioRenderer />
</template>

<script setup lang="ts">
	import { ControlBar, GridLayout, RoomAudioRenderer, useTracks } from '@mrksbnc/livekit-vue';
	import { Track } from 'livekit-client';

	const { trackReferences } = useTracks(
		[
			{ source: Track.Source.Camera, withPlaceholder: true },
			{ source: Track.Source.ScreenShare, withPlaceholder: false },
		],
		{ onlySubscribed: false },
	);
</script>`;

export const STAGE_ROOM_SNIPPET = `<LiveKitRoom
	class="room"
	:server-url="serverUrl"
	:token="token"
	:audio="true"
	:video="true"
>
	<Stage />
</LiveKitRoom>`;

export const THEME_SNIPPET = `<LiveKitRoom
	class="room"
	data-lk-theme="light"
	size="sm"
	:server-url="serverUrl"
	:token="token"
>
	<VideoConference />
</LiveKitRoom>`;

export const TOKENS_SNIPPET = `.room {
	--lk-accent-bg: #0b57d0;
	--lk-radius: 0.25rem;
}`;
