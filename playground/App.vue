<template>
	<main class="playground">
		<p>Connection state: {{ connectionState }}</p>
	</main>
</template>

<script setup lang="ts">
	import { ConnectionState, Room } from 'livekit-client';
	import { shallowRef } from 'vue';

	import { useProvideRoomContext } from '@/index';

	useProvideRoomContext(new Room({ adaptiveStream: true }));

	const connectionState = shallowRef<ConnectionState>(ConnectionState.Disconnected);
</script>

<style scoped>
	.playground {
		display: flex;
		height: 100%;
		align-items: center;
		justify-content: center;
	}
</style>
