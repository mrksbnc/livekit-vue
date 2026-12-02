import * as componentsCore from '@livekit/components-core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useToken } from '@/composables/useToken';

import { runInScope } from '../../test/scope';

function respondWith(body: unknown, init: ResponseInit = {}): Response {
	return new Response(JSON.stringify(body), { status: 200, ...init });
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
