import type { IncomingMessage, ServerResponse } from 'node:http';

import { AccessToken, RoomServiceClient } from 'livekit-server-sdk';
import { loadEnv, type Connect, type Plugin } from 'vite';

const TOKEN_TTL = '1h';
const MAX_PARAM_LENGTH = 64;

interface Credentials {
	readonly serverUrl: string;
	readonly apiKey: string;
	readonly apiSecret: string;
}

type Handler = (url: URL, credentials: Credentials) => Promise<unknown>;

class BadRequestError extends Error {}

function readCredentials(env: Record<string, string>): Credentials | undefined {
	const { LIVEKIT_URL: serverUrl, LIVEKIT_API_KEY: apiKey, LIVEKIT_API_SECRET: apiSecret } = env;

	if (!serverUrl || !apiKey || !apiSecret) {
		return undefined;
	}

	return { serverUrl, apiKey, apiSecret };
}

function readParam(url: URL, name: string): string {
	const value = url.searchParams.get(name)?.trim() ?? '';

	if (value === '' || value.length > MAX_PARAM_LENGTH) {
		throw new BadRequestError(`Pass a ${name} of 1 to ${MAX_PARAM_LENGTH} characters.`);
	}

	return value;
}

function sendJson(response: ServerResponse, status: number, body: unknown): void {
	response.statusCode = status;
	response.setHeader('Content-Type', 'application/json');
	response.setHeader('Cache-Control', 'no-store');
	response.end(JSON.stringify(body));
}

/** Signs a token that lets `name` join `room`, and returns it with the server URL. */
async function createToken(url: URL, credentials: Credentials): Promise<unknown> {
	const room = readParam(url, 'room');
	const name = readParam(url, 'name');
	const token = new AccessToken(credentials.apiKey, credentials.apiSecret, {
		identity: `${name}-${crypto.randomUUID().slice(0, 8)}`,
		name,
		ttl: TOKEN_TTL,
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

	return { serverUrl: credentials.serverUrl, token: await token.toJwt() };
}

/** Lists the names of the participants in `room`. A room that does not exist yet has none. */
async function listParticipants(url: URL, credentials: Credentials): Promise<unknown> {
	const room = readParam(url, 'room');
	const host = credentials.serverUrl.replace(/^ws/u, 'http');
	const client = new RoomServiceClient(host, credentials.apiKey, credentials.apiSecret);
	const participants = await client.listParticipants(room).catch(() => []);

	return {
		participants: participants.map((participant) => participant.name || participant.identity),
	};
}

const ROUTES = new Map<string, Handler>([
	['/api/token', createToken],
	['/api/participants', listParticipants],
]);

function createMiddleware(
	getCredentials: () => Credentials | undefined,
): Connect.NextHandleFunction {
	return (request: IncomingMessage, response: ServerResponse, next: Connect.NextFunction) => {
		const url = new URL(request.url ?? '', 'http://localhost');
		const credentials = getCredentials();

		if (url.pathname === '/api/status') {
			sendJson(response, 200, { configured: credentials !== undefined });
			return;
		}

		const handler = ROUTES.get(url.pathname);

		if (handler === undefined) {
			next();
			return;
		}

		if (credentials === undefined) {
			sendJson(response, 500, {
				error: 'Set LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET in example/.env.local.',
			});
			return;
		}

		handler(url, credentials)
			.then((body) => {
				sendJson(response, 200, body);
			})
			.catch((error: unknown) => {
				const status = error instanceof BadRequestError ? 400 : 500;

				sendJson(response, status, { error: error instanceof Error ? error.message : 'Error' });
			});
	};
}

/**
 * Serves the API of the example on `vite` and `vite preview`:
 *
 * - `GET /api/token?room=<room>&name=<name>` signs a participant token.
 * - `GET /api/participants?room=<room>` lists who is in a room.
 * - `GET /api/status` tells whether the credentials are set.
 *
 * It reads the credentials from `.env.local`, so the API secret stays on the server. In
 * production, your own backend serves these endpoints.
 */
export function liveKitApi(): Plugin {
	let credentials: Credentials | undefined;
	const middleware = createMiddleware(() => credentials);

	return {
		name: 'livekit-api',
		configResolved(config) {
			credentials = readCredentials(
				loadEnv(
					config.mode,
					typeof config.envDir === 'string' ? config.envDir : config.root,
					'LIVEKIT_',
				),
			);
		},
		configureServer(server) {
			server.middlewares.use(middleware);
		},
		configurePreviewServer(server) {
			server.middlewares.use(middleware);
		},
	};
}
