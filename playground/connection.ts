import { useLocalStorage } from '@vueuse/core';
import { computed, type ComputedRef, type Ref } from 'vue';

export interface PlaygroundConnection {
	readonly serverUrl: Ref<string>;
	readonly token: Ref<string>;
	readonly isComplete: ComputedRef<boolean>;
}

export function usePlaygroundConnection(): PlaygroundConnection {
	const serverUrl = useLocalStorage<string>(
		'lk-playground-server-url',
		import.meta.env.VITE_LIVEKIT_URL ?? '',
	);
	const token = useLocalStorage<string>(
		'lk-playground-token',
		import.meta.env.VITE_LIVEKIT_TOKEN ?? '',
	);

	const isComplete = computed<boolean>(() => {
		return serverUrl.value.trim() !== '' && token.value.trim() !== '';
	});

	const connection: PlaygroundConnection = { serverUrl, token, isComplete };

	return connection;
}
