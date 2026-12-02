import { log } from '@livekit/components-core';
import { ref, watchEffect, type Ref } from 'vue';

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

export function useToken(props: UseTokenArgs): UseToken {
	const token = ref<string | undefined>(undefined);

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
			const params = new URLSearchParams({
				...userInfo,
				roomName: props.roomName,
			});

			const res = await fetch(`${props.tokenEndpoint}?${params.toString()}`);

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
			token.value = await fetchToken();
		}

		return token.value;
	}

	watchEffect(() => {
		if (token.value !== undefined && token.value !== '') {
			return;
		}

		getToken(true).catch((error: unknown) => {
			log.error('Token fetch error:', error);
		});
	});

	const result: UseToken = {
		token,
		getToken,
	};

	return result;
}
