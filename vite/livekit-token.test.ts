import { createHmac } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { readCredentials, signParticipantToken, type LiveKitCredentials } from './livekit-token';

const CREDENTIALS: LiveKitCredentials = {
	serverUrl: 'wss://example.livekit.cloud',
	apiKey: 'APIkey',
	apiSecret: 'secret',
};

function decode(part: string | undefined): unknown {
	const value: unknown = JSON.parse(Buffer.from(part ?? '', 'base64url').toString());

	return value;
}

describe('signParticipantToken', () => {
	it('signs an HS256 token with the room grants', () => {
		const token = signParticipantToken(CREDENTIALS, 'alice', 'room-a', 1000);
		const [header, payload, signature] = token.split('.');

		expect(decode(header)).toEqual({ alg: 'HS256', typ: 'JWT' });
		expect(decode(payload)).toEqual({
			iss: 'APIkey',
			sub: 'alice',
			name: 'alice',
			nbf: 990,
			exp: 1000 + 6 * 60 * 60,
			video: {
				room: 'room-a',
				roomJoin: true,
				canPublish: true,
				canSubscribe: true,
				canPublishData: true,
			},
		});
		expect(signature).toBe(
			createHmac('sha256', 'secret').update(`${header}.${payload}`).digest('base64url'),
		);
	});
});

describe('readCredentials', () => {
	it('reads the URL, key and secret', () => {
		expect(
			readCredentials({
				LIVEKIT_URL: 'wss://example.livekit.cloud',
				LIVEKIT_API_KEY: 'APIkey',
				LIVEKIT_API_SECRET: 'secret',
			}),
		).toEqual(CREDENTIALS);
	});

	it('returns undefined when a value is missing', () => {
		expect(readCredentials({ LIVEKIT_URL: 'wss://example.livekit.cloud' })).toBeUndefined();
		expect(readCredentials({})).toBeUndefined();
	});
});
