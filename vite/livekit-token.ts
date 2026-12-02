import { createHmac, randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { loadEnv, type Plugin } from 'vite';

export const LIVEKIT_TOKEN_PATH = '/livekit-token';

const TOKEN = {
	ROOM: 'livekit-vue-playground',
	IDENTITY_PREFIX: 'playground-',
	TTL_SECONDS: 6 * 60 * 60,
	CLOCK_SKEW_SECONDS: 10,
} as const;

export interface LiveKitCredentials {
	readonly serverUrl: string;
	readonly apiKey: string;
	readonly apiSecret: string;
}

export interface LiveKitTokenResponse {
	readonly serverUrl: string;
	readonly token: string;
	readonly identity: string;
	readonly room: string;
}

function base64Url(value: string): string {
	return Buffer.from(value).toString('base64url');
}

export function signParticipantToken(
	credentials: LiveKitCredentials,
	identity: string,
	room: string,
	now: number = Math.floor(Date.now() / 1000),
): string {
	const header = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
	const payload = base64Url(
		JSON.stringify({
			iss: credentials.apiKey,
			sub: identity,
			name: identity,
			nbf: now - TOKEN.CLOCK_SKEW_SECONDS,
			exp: now + TOKEN.TTL_SECONDS,
			video: {
				room,
				roomJoin: true,
				canPublish: true,
				canSubscribe: true,
				canPublishData: true,
			},
		}),
	);
	const signature = createHmac('sha256', credentials.apiSecret)
		.update(`${header}.${payload}`)
		.digest('base64url');

	return `${header}.${payload}.${signature}`;
}

export function readCredentials(
	env: Readonly<Partial<Record<string, string>>>,
): LiveKitCredentials | undefined {
	const serverUrl = env.LIVEKIT_URL ?? '';
	const apiKey = env.LIVEKIT_API_KEY ?? '';
	const apiSecret = env.LIVEKIT_API_SECRET ?? '';

	if (serverUrl === '' || apiKey === '' || apiSecret === '') {
		return undefined;
	}

	return { serverUrl, apiKey, apiSecret };
}

function createTokenResponse(credentials: LiveKitCredentials): LiveKitTokenResponse {
	const identity = `${TOKEN.IDENTITY_PREFIX}${randomUUID().slice(0, 8)}`;
	const token = signParticipantToken(credentials, identity, TOKEN.ROOM);

	return { serverUrl: credentials.serverUrl, token, identity, room: TOKEN.ROOM };
}

export function liveKitToken(envDir: string): Plugin {
	let credentials: LiveKitCredentials | undefined;

	return {
		name: 'livekit-token',
		apply: 'serve',
		config(_config, { mode }) {
			credentials = readCredentials(loadEnv(mode, envDir, 'LIVEKIT_'));

			if (credentials === undefined) {
				return undefined;
			}

			return {
				define: {
					'import.meta.env.VITE_LIVEKIT_TOKEN_PATH': JSON.stringify(LIVEKIT_TOKEN_PATH),
				},
			};
		},
		configureServer(server) {
			server.middlewares.use(
				LIVEKIT_TOKEN_PATH,
				(request: IncomingMessage, response: ServerResponse) => {
					if (credentials === undefined || request.method !== 'GET') {
						response.statusCode = 404;
						response.end();
						return;
					}

					response.setHeader('Content-Type', 'application/json');
					response.setHeader('Cache-Control', 'no-store');
					response.end(JSON.stringify(createTokenResponse(credentials)));
				},
			);
		},
	};
}
