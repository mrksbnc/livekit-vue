import { Participant } from 'livekit-client';
import { afterEach, describe, expect, it } from 'vitest';

import { runInScope, stopScopes } from '../../test/scope.ts';
import {
	avatarFromMetadata,
	avatarHue,
	getInitials,
	useParticipantAvatar,
} from './useParticipantAvatar.ts';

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
	afterEach(stopScopes);

	it('gives one name the same hue and keeps it in range', () => {
		expect(avatarHue('ada')).toBe(avatarHue('ada'));
		expect(avatarHue('ada')).not.toBe(avatarHue('grace'));

		const hues = new Set(['simulated-0', 'simulated-1', 'simulated-2'].map(avatarHue));

		expect(hues.size).toBe(3);

		for (const name of ['', 'a', 'user-3', 'a-very-long-identity-with-many-characters']) {
			expect(avatarHue(name)).toBeGreaterThanOrEqual(0);
			expect(avatarHue(name)).toBeLessThan(360);
		}
	});

	it('ignores the case and the spaces around a name', () => {
		expect(avatarHue(' Ada Lovelace ')).toBe(avatarHue('ada lovelace'));
	});

	it('spreads similar names over the whole circle', () => {
		const sectors = new Set(
			Array.from({ length: 36 }, (_, i) => Math.floor(avatarHue(`simulated-${i}`) / 30)),
		);

		expect(sectors.size).toBeGreaterThanOrEqual(11);
	});

	it('takes the hue from the name of the participant, not from the identity', () => {
		const ada = new Participant('PA_1', 'id-1', 'Ada Lovelace');
		const sameName = new Participant('PA_2', 'id-2', 'Ada Lovelace');
		const { result } = runInScope(() => ({
			first: useParticipantAvatar({ participant: ada }),
			second: useParticipantAvatar({ participant: sameName }),
		}));

		expect(result.first.hue.value).toBe(avatarHue('Ada Lovelace'));
		expect(result.second.hue.value).toBe(result.first.hue.value);
	});
});
