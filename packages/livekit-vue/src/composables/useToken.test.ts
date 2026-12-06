import * as componentsCore from '@livekit/components-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { reactive } from 'vue';

import { useToken } from '#/composables/useToken.ts';

import { runInScope } from '../../test/scope.ts';

function respondWith(body: unknown, init: ResponseInit = {}): Response {
	return new Response(JSON.stringify(body), { status: 200, ...init });
}

/** The URL of a request that the composable made with a URL string. */
function urlOf(input: unknown): URL {
	if (typeof input !== 'string') {
		throw new TypeError('fetch was not called with a URL string');
	}

	return new URL(input, 'http://localhost');
}

describe('useToken', () => {
	const fetchMock = vi.fn<typeof fetch>();

	beforeEach(() => {
		fetchMock.mockReset();
		vi.stubGlobal('fetch', fetchMock);
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it('fetches a token for the user and the room', async () => {
		fetchMock.mockResolvedValue(respondWith({ accessToken: 'token-1' }));

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice', name: 'Alice' } },
			}),
		);

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-1');
		});

		const input = fetchMock.mock.calls[0]?.[0];

		if (typeof input !== 'string') {
			throw new Error('fetch was not called with a URL string');
		}

		const url = new URL(input, 'http://localhost');

		expect(url.pathname).toBe('/token');
		expect(Object.fromEntries(url.searchParams)).toEqual({
			identity: 'alice',
			name: 'Alice',
			roomName: 'standup',
		});
	});

	it('adds the room and the user to the query that the endpoint has', async () => {
		fetchMock.mockResolvedValue(respondWith({ accessToken: 'token-1' }));

		runInScope(() =>
			useToken({
				tokenEndpoint: '/api/token?env=dev',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await vi.waitFor(() => {
			expect(fetchMock).toHaveBeenCalledOnce();
		});

		expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/token?env=dev&roomName=standup&identity=alice');
	});

	it('starts the query of an endpoint that has none', async () => {
		fetchMock.mockResolvedValue(respondWith({ accessToken: 'token-1' }));

		runInScope(() =>
			useToken({
				tokenEndpoint: 'https://example.test/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await vi.waitFor(() => {
			expect(fetchMock).toHaveBeenCalledOnce();
		});

		expect(fetchMock.mock.calls[0]?.[0]).toBe(
			'https://example.test/token?roomName=standup&identity=alice',
		);
	});

	it('does not fetch without an endpoint or an identity', async () => {
		const { result } = runInScope(() =>
			useToken({ tokenEndpoint: '', roomName: 'standup', options: { userInfo: {} } }),
		);

		await expect(result.getToken()).resolves.toBeUndefined();
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it('keeps the token until a refresh is asked for', async () => {
		fetchMock
			.mockResolvedValueOnce(respondWith({ accessToken: 'token-1' }))
			.mockResolvedValueOnce(respondWith({ accessToken: 'token-2' }));

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-1');
		});

		await expect(result.getToken()).resolves.toBe('token-1');
		await expect(result.getToken(true)).resolves.toBe('token-2');
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('keeps the token when a refresh for the same room and user fails', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		fetchMock
			.mockResolvedValueOnce(respondWith({ accessToken: 'token-1' }))
			.mockResolvedValueOnce(respondWith({}, { status: 503, statusText: 'Service Unavailable' }))
			.mockRejectedValueOnce(new Error('offline'))
			.mockResolvedValueOnce(respondWith({ accessToken: 'token-2' }));

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-1');
		});

		await expect(result.getToken(true)).resolves.toBe('token-1');
		expect(logSpy).toHaveBeenCalledWith('Token fetch failed: 503 Service Unavailable');
		await expect(result.getToken(true)).resolves.toBe('token-1');
		expect(result.token.value).toBe('token-1');

		await expect(result.getToken(true)).resolves.toBe('token-2');
	});

	it.each([
		['room', { roomName: 'retro' }],
		['user', { options: { userInfo: { identity: 'bob' } } }],
		['endpoint', { tokenEndpoint: '/other-token' }],
	])('removes the token when the fetch for another %s fails', async (_case, change) => {
		vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});
		fetchMock
			.mockResolvedValueOnce(respondWith({ accessToken: 'token-1' }))
			.mockResolvedValueOnce(respondWith({}, { status: 500, statusText: 'Internal Server Error' }));

		const props = reactive({
			tokenEndpoint: '/token',
			roomName: 'standup',
			options: { userInfo: { identity: 'alice' } },
		});
		const { result } = runInScope(() => useToken(props));

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-1');
		});

		Object.assign(props, change);

		await vi.waitFor(() => {
			expect(result.token.value).toBeUndefined();
		});
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('fetches a new token when the room changes', async () => {
		fetchMock.mockImplementation((input) => {
			const room = urlOf(input).searchParams.get('roomName');

			return Promise.resolve(respondWith({ accessToken: `token-for-${room}` }));
		});
		const props = reactive({
			tokenEndpoint: '/token',
			roomName: 'standup',
			options: { userInfo: { identity: 'alice' } },
		});
		const { result } = runInScope(() => useToken(props));

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-for-standup');
		});

		props.roomName = 'retro';

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-for-retro');
		});
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it('does not send a field of the user that is undefined', async () => {
		fetchMock.mockResolvedValue(respondWith({ accessToken: 'token-1' }));

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice', name: undefined } },
			}),
		);

		await vi.waitFor(() => {
			expect(result.token.value).toBe('token-1');
		});

		const url = urlOf(fetchMock.mock.calls[0]?.[0]);

		expect(Object.fromEntries(url.searchParams)).toEqual({
			identity: 'alice',
			roomName: 'standup',
		});
	});

	it('returns no token and logs when the endpoint fails', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		fetchMock.mockResolvedValue(
			respondWith({}, { status: 500, statusText: 'Internal Server Error' }),
		);

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await expect(result.getToken(true)).resolves.toBeUndefined();
		expect(logSpy).toHaveBeenCalledWith('Token fetch failed: 500 Internal Server Error');
	});

	it('returns no token when the response has none', async () => {
		fetchMock.mockResolvedValue(respondWith({ accessToken: 42 }));

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await expect(result.getToken(true)).resolves.toBeUndefined();
	});

	it('returns no token and logs when the request throws', async () => {
		const logSpy = vi.spyOn(componentsCore.log, 'error').mockImplementation(() => {});

		fetchMock.mockRejectedValue(new Error('offline'));

		const { result } = runInScope(() =>
			useToken({
				tokenEndpoint: '/token',
				roomName: 'standup',
				options: { userInfo: { identity: 'alice' } },
			}),
		);

		await expect(result.getToken(true)).resolves.toBeUndefined();
		expect(logSpy).toHaveBeenCalledWith('Token fetch error:', expect.any(Error));
	});
});
