import { describe, expect, it } from 'vitest';

import { avatarFromMetadata, avatarHue, getInitials } from './useParticipantAvatar';

describe('getInitials', () => {
	it.each([
		['Ada Lovelace', 'AL'],
		['ada', 'A'],
		['  grace   brewster murray hopper ', 'GH'],
		['user-3', 'U3'],
		['alan.turing', 'AT'],
		['ada@example.com', 'A'],
		['élodie durand', 'ÉD'],
		['', ''],
		['   ', ''],
	])('turns %j into %j', (name, initials) => {
		expect(getInitials(name)).toBe(initials);
	});
});

describe('avatarFromMetadata', () => {
	it('reads the first image URL among the avatar keys', () => {
		expect(avatarFromMetadata('{"avatar":"https://example.com/a.png"}')).toBe(
			'https://example.com/a.png',
		);
		expect(avatarFromMetadata('{"avatarUrl":"/avatars/ada.png","picture":"https://x/b.png"}')).toBe(
			'/avatars/ada.png',
		);
		expect(avatarFromMetadata('{"picture":"data:image/png;base64,AAAA"}')).toBe(
			'data:image/png;base64,AAAA',
		);
	});

	it('ignores metadata that is not a JSON object or has no image URL', () => {
		expect(avatarFromMetadata(undefined)).toBeUndefined();
		expect(avatarFromMetadata('')).toBeUndefined();
		expect(avatarFromMetadata('plain text')).toBeUndefined();
		expect(avatarFromMetadata('["https://example.com/a.png"]')).toBeUndefined();
		expect(avatarFromMetadata('{"avatar":42}')).toBeUndefined();
	});

	it('refuses URLs that are not images over http, https, data or blob', () => {
		expect(avatarFromMetadata('{"avatar":"javascript:alert(1)"}')).toBeUndefined();
		expect(avatarFromMetadata('{"avatar":"data:text/html,<p>hi</p>"}')).toBeUndefined();
		expect(avatarFromMetadata('{"avatar":"avatars/ada.png"}')).toBeUndefined();
	});
});

describe('avatarHue', () => {
	it('gives one identity the same hue and keeps it in range', () => {
		expect(avatarHue('ada')).toBe(avatarHue('ada'));
		expect(avatarHue('ada')).not.toBe(avatarHue('grace'));

		const hues = new Set(['simulated-0', 'simulated-1', 'simulated-2'].map(avatarHue));

		expect(hues.size).toBe(3);

		for (const identity of ['', 'a', 'user-3', 'a-very-long-identity-with-many-characters']) {
			expect(avatarHue(identity)).toBeGreaterThanOrEqual(0);
			expect(avatarHue(identity)).toBeLessThan(360);
		}
	});
});
