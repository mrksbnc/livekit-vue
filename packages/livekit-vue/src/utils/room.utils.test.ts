import { describe, expect, it } from 'vitest';

import { roomOptionsStringifyReplacer } from '@/utils/room.utils';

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
