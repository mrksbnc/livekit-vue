import { TokenVerifier } from 'livekit-server-sdk';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
	readCredentials,
	signParticipantToken,
	toApiUrl,
	type LiveKitCredentials,
} from './livekit-token.ts';

const CREDENTIALS: LiveKitCredentials = {
	serverUrl: 'wss://example.livekit.cloud',
	apiKey: 'APIkey',
	apiSecret: 'secret',
};

describe('signParticipantToken', () => {
	beforeEach(() => {
		vi.useFakeTimers({ now: 1_000_000, toFake: ['Date'] });
	});

	afterEach(() => {
		vi.useRealTimers();
	});

	it('signs a six-hour token with the room grants', async () => {
		const token = await signParticipantToken(CREDENTIALS, 'alice', 'room-a');
		const claims = await new TokenVerifier('APIkey', 'secret').verify(token);

		expect(claims).toEqual({
			iss: 'APIkey',
			sub: 'alice',
			name: 'alice',
			nbf: 1000,
			exp: 1000 + 6 * 60 * 60,
			video: {
				room: 'room-a',
				roomJoin: true,
				canPublish: true,
				canSubscribe: true,
				canPublishData: true,
				canUpdateOwnMetadata: true,
			},
		});
	});

	it('signs with the API secret', async () => {
		const token = await signParticipantToken(CREDENTIALS, 'alice', 'room-a');

		await expect(new TokenVerifier('APIkey', 'other').verify(token)).rejects.toThrow(
			'signature verification failed',
		);
	});
});

describe('toApiUrl', () => {
	it('gives the HTTP address of a WebSocket address', () => {
		expect(toApiUrl('wss://example.livekit.cloud')).toBe('https://example.livekit.cloud');
		expect(toApiUrl('ws://localhost:7880')).toBe('http://localhost:7880');
		expect(toApiUrl('https://example.livekit.cloud')).toBe('https://example.livekit.cloud');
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
