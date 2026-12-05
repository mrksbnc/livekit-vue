export const LIBRARY_PACKAGES = '@mrksbnc/livekit-vue livekit-client';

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
	--vlk-accent-bg: #0b57d0;
	--vlk-radius: 0.25rem;
}`;

export const BACKGROUND_PACKAGES = '@livekit/track-processors';

export const BACKGROUND_SNIPPET = `<template>
	<VideoConference>
		<template #camera-menu="{ track }">
			<BackgroundEffectSelect
				v-model:effect="effect"
				:track="track"
				:images="images"
			/>
		</template>
	</VideoConference>
</template>

<script setup lang="ts">
	import {
		BackgroundEffectSelect,
		type BackgroundEffect,
		type BackgroundImage,
	} from '@mrksbnc/livekit-vue/background';
	import { ref } from 'vue';

	const effect = ref<BackgroundEffect>({ mode: 'none' });
	const images: BackgroundImage[] = [{ url: '/backgrounds/office.jpg', label: 'Office' }];
</script>`;

export const CSS_VARIABLES_SNIPPET = `/* Every room, in both themes */
.lk-room-container {
	--vlk-accent-bg: #0b57d0;
	--vlk-accent-hover-bg: #2f6fdc;
	--vlk-tile-radius: 0.5rem;
	--vlk-control-bar-radius: 2rem;
}

/* Only rooms in the light theme */
[data-lk-theme='light'] .lk-room-container {
	--vlk-bg: #fafaf9;
}`;

export const AVATAR_SNIPPET = `<script setup lang="ts">
	import { useProvideAvatarContext } from '@mrksbnc/livekit-vue';

	// Every avatar below this component loads only the pictures of your own host.
	useProvideAvatarContext({
		allowUrl: (url) => url.startsWith('https://cdn.example.com/avatars/'),
	});
</script>`;
