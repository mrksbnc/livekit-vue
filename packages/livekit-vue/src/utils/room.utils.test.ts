import { describe, expect, it } from 'vitest';

import { getTokenSession, roomOptionsStringifyReplacer } from '#/utils/room.utils.ts';

describe('roomOptionsStringifyReplacer', () => {
	it('replaces a processor with its name', () => {
		const options = { video: { processor: { name: 'blur', init: () => {} } } };

		expect(JSON.stringify(options, roomOptionsStringifyReplacer)).toBe(
			'{"video":{"processor":"blur"}}',
		);
	});

	it('replaces an enabled encryption setting with a marker', () => {
		expect(JSON.stringify({ e2ee: { keyProvider: {} } }, roomOptionsStringifyReplacer)).toBe(
			'{"e2ee":"e2ee-enabled"}',
		);
		expect(JSON.stringify({ e2ee: false }, roomOptionsStringifyReplacer)).toBe('{"e2ee":false}');
	});

	it('replaces the encryption options, which can not be serialized', () => {
		const e2eeManager: { room?: object } = {};
		e2eeManager.room = { e2eeManager };

		expect(JSON.stringify({ encryption: { e2eeManager } }, roomOptionsStringifyReplacer)).toBe(
			'{"encryption":"encryption-enabled"}',
		);
	});

	it('keeps every other value', () => {
		expect(JSON.stringify({ adaptiveStream: true }, roomOptionsStringifyReplacer)).toBe(
			'{"adaptiveStream":true}',
		);
	});
});

/** A token in the form of an access token, without a real signature. */
function token(payload: unknown): string {
	const bytes = new TextEncoder().encode(JSON.stringify(payload));
	const base64 = btoa(String.fromCodePoint(...bytes));
	const body = base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

	return `header.${body}.signature`;
}

describe('getTokenSession', () => {
	it('is the same for two tokens for one room and participant', () => {
		const first = token({ sub: 'zoë', video: { room: 'standup' }, exp: 1 });
		const refreshed = token({ sub: 'zoë', video: { room: 'standup' }, exp: 2 });

		expect(first).not.toBe(refreshed);
		expect(getTokenSession(first)).toBe(getTokenSession(refreshed));
	});

	it('differs for another room or another participant', () => {
		const session = getTokenSession(token({ sub: 'ada', video: { room: 'standup' } }));

		expect(getTokenSession(token({ sub: 'ada', video: { room: 'retro' } }))).not.toBe(session);
		expect(getTokenSession(token({ sub: 'bob', video: { room: 'standup' } }))).not.toBe(session);
	});

	it('is the token itself when the token can not be read', () => {
		expect(getTokenSession('mock-token')).toBe('mock-token');
		expect(getTokenSession(token({ sub: 'ada' }))).toBe(token({ sub: 'ada' }));
		expect(getTokenSession(token('text'))).toBe(token('text'));
	});

	it('is empty without a token', () => {
		expect(getTokenSession(undefined)).toBe('');
		expect(getTokenSession('')).toBe('');
	});
});
