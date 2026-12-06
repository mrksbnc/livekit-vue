import { log } from '@livekit/components-core';
import { ref, watch, type Ref } from 'vue';

export interface UserInfo {
	readonly identity?: string;
	readonly name?: string;
	readonly metadata?: string;
}

export interface UseTokenProps {
	readonly identity?: string;
	readonly metadata?: string;
}

export interface UseTokenOptions {
	readonly userInfo?: UserInfo;
}

export interface UseTokenArgs {
	readonly tokenEndpoint: string | undefined;
	readonly roomName: string;
	readonly options?: UseTokenOptions;
}

export interface UseToken {
	readonly token: Ref<string | undefined>;
	readonly getToken: (refreshToken?: boolean) => Promise<string | undefined>;
}

function getAccessToken(data: unknown): string | undefined {
	if (typeof data !== 'object' || data === null || !('accessToken' in data)) {
		return undefined;
	}

	return typeof data.accessToken === 'string' ? data.accessToken : undefined;
}

function toQuery(roomName: string, userInfo: UserInfo): URLSearchParams {
	const params = new URLSearchParams({ roomName });

	for (const [key, value] of Object.entries(userInfo)) {
		// A field that is set to `undefined` would be sent as the text "undefined".
		if (typeof value === 'string') {
			params.set(key, value);
		}
	}

	return params;
}

/** The endpoint can have a query of its own, such as `/api/token?env=dev`. */
function withQuery(endpoint: string, params: URLSearchParams): string {
	const separator = endpoint.includes('?') ? '&' : '?';

	return `${endpoint}${separator}${params.toString()}`;
}

export function useToken(props: UseTokenArgs): UseToken {
	const token = ref<string | undefined>(undefined);

	let lastRequest = 0;
	/** The endpoint, the room and the user that the token in hand is for. */
	let tokenTarget: string | undefined;

	function currentTarget(): string {
		return JSON.stringify([props.tokenEndpoint, props.roomName, props.options?.userInfo?.identity]);
	}

	async function fetchToken(): Promise<string | undefined> {
		const userInfo = props.options?.userInfo;

		if (
			props.tokenEndpoint === undefined ||
			props.tokenEndpoint === '' ||
			userInfo?.identity === undefined ||
			userInfo.identity === ''
		) {
			return undefined;
		}

		try {
			const params = toQuery(props.roomName, userInfo);
			const res = await fetch(withQuery(props.tokenEndpoint, params));

			if (!res.ok) {
				log.error(`Token fetch failed: ${res.status} ${res.statusText}`);

				return undefined;
			}

			const data: unknown = await res.json();

			return getAccessToken(data);
		} catch (error) {
			log.error('Token fetch error:', error);

			return undefined;
		}
	}

	async function getToken(refreshToken?: boolean): Promise<string | undefined> {
		if (refreshToken === true || token.value === undefined) {
			lastRequest += 1;

			const request = lastRequest;
			const target = currentTarget();
			const fetched = await fetchToken();

			// A slow answer for an earlier room must not replace the token of the current one. A
			// fetch that fails keeps the token in hand when that is for the same room and user: it
			// is still good, and a room that is connected with it stays connected.
			if (request === lastRequest && (fetched !== undefined || target !== tokenTarget)) {
				token.value = fetched;
				tokenTarget = fetched === undefined ? undefined : target;
			}
		}

		return token.value;
	}

	// The token is for one endpoint, room and user. When one of them changes, it is fetched again.
	watch(
		() =>
			[props.tokenEndpoint, props.roomName, JSON.stringify(props.options?.userInfo ?? {})] as const,
		() => {
			getToken(true).catch((error: unknown) => {
				log.error('Token fetch error:', error);
			});
		},
		{ immediate: true },
	);

	const result: UseToken = {
		token,
		getToken,
	};

	return result;
}
