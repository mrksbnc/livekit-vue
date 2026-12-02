import { useLocalStorage } from '@vueuse/core';
import { computed, ref, type ComputedRef, type Ref } from 'vue';

export interface PlaygroundConnection {
	readonly serverUrl: Ref<string>;
	readonly token: Ref<string>;
	readonly isComplete: ComputedRef<boolean>;
	readonly canRequestToken: boolean;
	readonly isRequestingToken: Ref<boolean>;
	readonly requestToken: () => Promise<void>;
}

interface TokenResponse {
	readonly serverUrl: string;
	readonly token: string;
}

function isTokenResponse(value: unknown): value is TokenResponse {
	return (
		typeof value === 'object' &&
		value !== null &&
		'serverUrl' in value &&
		typeof value.serverUrl === 'string' &&
		'token' in value &&
		typeof value.token === 'string'
	);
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
	const isRequestingToken = ref<boolean>(false);
	const tokenPath = import.meta.env.VITE_LIVEKIT_TOKEN_PATH;
	const canRequestToken = tokenPath !== undefined;

	const isComplete = computed<boolean>(() => {
		return serverUrl.value.trim() !== '' && token.value.trim() !== '';
	});

	async function requestToken(): Promise<void> {
		if (tokenPath === undefined) {
			return;
		}

		isRequestingToken.value = true;

		try {
			const response = await fetch(tokenPath, { cache: 'no-store' });

			if (!response.ok) {
				throw new Error(`The token request failed with status ${response.status}.`);
			}

			const body: unknown = await response.json();

			if (!isTokenResponse(body)) {
				throw new Error('The token response has no server URL or token.');
			}

			serverUrl.value = body.serverUrl;
			token.value = body.token;
		} finally {
			isRequestingToken.value = false;
		}
	}

	const connection: PlaygroundConnection = {
		serverUrl,
		token,
		isComplete,
		canRequestToken,
		isRequestingToken,
		requestToken,
	};

	return connection;
}
