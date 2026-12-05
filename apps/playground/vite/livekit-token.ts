import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';

import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { loadEnv, type Connect, type Plugin } from 'vite';

export const LIVEKIT_TOKEN_PATH = '/livekit-token';

export const LIVEKIT_PARTICIPANTS_PATH = '/livekit-participants';

const TOKEN = {
	ROOM: 'livekit-vue-playground',
	IDENTITY_PREFIX: 'playground-',
	TTL: '6h',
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

export interface LiveKitParticipantsResponse {
	readonly count: number;
}

/** The server API has an HTTP address. The address of a client starts with `ws`. */
export function toApiUrl(serverUrl: string): string {
	return serverUrl.replace(/^ws/u, 'http');
}

/** How many participants are in the room of the playground. A room that is not open has none. */
async function countParticipants(credentials: LiveKitCredentials): Promise<number> {
	const rooms = await new RoomServiceClient(
		toApiUrl(credentials.serverUrl),
		credentials.apiKey,
		credentials.apiSecret,
	).listRooms([TOKEN.ROOM]);

	return rooms.reduce((count, room) => count + room.numParticipants, 0);
}

export function signParticipantToken(
	credentials: LiveKitCredentials,
	identity: string,
	room: string,
): Promise<string> {
	const token = new AccessToken(credentials.apiKey, credentials.apiSecret, {
		identity,
		name: identity,
		ttl: TOKEN.TTL,
	});

	token.addGrant({
		room,
		roomJoin: true,
		canPublish: true,
		canSubscribe: true,
		canPublishData: true,
		// The raised hand is an attribute of the participant.
		canUpdateOwnMetadata: true,
	});

	return token.toJwt();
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

async function createTokenResponse(credentials: LiveKitCredentials): Promise<LiveKitTokenResponse> {
	const identity = `${TOKEN.IDENTITY_PREFIX}${randomUUID().slice(0, 8)}`;
	const token = await signParticipantToken(credentials, identity, TOKEN.ROOM);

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
					'import.meta.env.VITE_LIVEKIT_PARTICIPANTS_PATH':
						JSON.stringify(LIVEKIT_PARTICIPANTS_PATH),
				},
			};
		},
		configureServer(server) {
			server.middlewares.use(
				LIVEKIT_TOKEN_PATH,
				(request: IncomingMessage, response: ServerResponse, next: Connect.NextFunction) => {
					if (credentials === undefined || request.method !== 'GET') {
						response.statusCode = 404;
						response.end();
						return;
					}

					createTokenResponse(credentials)
						.then((body) => {
							response.setHeader('Content-Type', 'application/json');
							response.setHeader('Cache-Control', 'no-store');
							response.end(JSON.stringify(body));
						})
						.catch(next);
				},
			);
			server.middlewares.use(
				LIVEKIT_PARTICIPANTS_PATH,
				(request: IncomingMessage, response: ServerResponse, next: Connect.NextFunction) => {
					if (credentials === undefined || request.method !== 'GET') {
						response.statusCode = 404;
						response.end();
						return;
					}

					countParticipants(credentials)
						.then((count) => {
							const body: LiveKitParticipantsResponse = { count };

							response.setHeader('Content-Type', 'application/json');
							response.setHeader('Cache-Control', 'no-store');
							response.end(JSON.stringify(body));
						})
						.catch(next);
				},
			);
		},
	};
}
