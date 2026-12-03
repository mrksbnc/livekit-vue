import { mount, type VueWrapper } from '@vue/test-utils';
import { Participant, ParticipantEvent, Room, Track } from 'livekit-client';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';

import {
	ParticipantAvatar,
	ParticipantContextProvider,
	ParticipantTile,
	RoomContextProvider,
} from '@/components';

interface ParticipantOptions {
	readonly name?: string;
	readonly metadata?: string;
	readonly attributes?: Record<string, string>;
}

function participant(identity: string, options: ParticipantOptions = {}): Participant {
	return new Participant(
		`PA_${identity}`,
		identity,
		options.name,
		options.metadata,
		options.attributes,
	);
}

function avatarOf(p: Participant, props: Record<string, unknown> = {}): VueWrapper {
	return mount(ParticipantContextProvider, {
		props: { participant: p },
		slots: { default: () => h(ParticipantAvatar, props) },
	});
}

describe('ParticipantAvatar', () => {
	it('shows the image from the participant attributes', () => {
		const wrapper = avatarOf(
			participant('ada', { name: 'Ada', attributes: { avatar: 'https://example.com/ada.png' } }),
		);

		expect(wrapper.get('.lk-participant-avatar').attributes('data-lk-avatar')).toBe('image');
		expect(wrapper.get('img').attributes('src')).toBe('https://example.com/ada.png');
		expect(wrapper.get('img').attributes('alt')).toBe('');
	});

	it('shows the image from JSON metadata when no attribute has one', () => {
		const wrapper = avatarOf(
			participant('ada', { metadata: '{"avatarUrl":"https://example.com/meta.png"}' }),
		);

		expect(wrapper.get('img').attributes('src')).toBe('https://example.com/meta.png');
	});

	it('prefers the src prop to the participant data', () => {
		const wrapper = avatarOf(
			participant('ada', { attributes: { avatar: 'https://example.com/ada.png' } }),
			{ src: 'https://example.com/prop.png' },
		);

		expect(wrapper.get('img').attributes('src')).toBe('https://example.com/prop.png');
	});

	it('shows the initials of the name without an image', () => {
		const wrapper = avatarOf(participant('ada', { name: 'Ada Lovelace' }));
		const avatar = wrapper.get('.lk-participant-avatar');

		expect(avatar.attributes('data-lk-avatar')).toBe('initials');
		expect(avatar.text()).toBe('AL');
		expect(avatar.attributes('style')).toMatch(/--vlk-avatar-hue: \d+/u);
		expect(wrapper.find('img').exists()).toBe(false);
	});

	it('falls back to the initials of the identity', () => {
		expect(avatarOf(participant('grace-hopper')).text()).toBe('GH');
	});

	it('falls back to the initials when the image fails to load', async () => {
		const wrapper = avatarOf(
			participant('ada', { name: 'Ada', attributes: { avatar: 'https://example.com/404.png' } }),
		);

		await wrapper.get('img').trigger('error');
		await nextTick();

		expect(wrapper.find('img').exists()).toBe(false);
		expect(wrapper.get('.lk-participant-avatar').text()).toBe('A');
	});

	it('uses the name prop without a participant, and the icon without a name', () => {
		expect(mount(ParticipantAvatar, { props: { name: 'Alan Turing' } }).text()).toBe('AT');

		const empty = mount(ParticipantAvatar, { props: { name: '' } });

		expect(empty.get('.lk-participant-avatar').attributes('data-lk-avatar')).toBe('icon');
		expect(empty.find('.lk-participant-placeholder-icon').exists()).toBe(true);
	});
});

describe('ParticipantTile avatar', () => {
	it('shows no icon for a participant without an identity, until the name arrives', async () => {
		const local = participant('');
		const wrapper = avatarOf(local);

		expect(wrapper.get('.lk-participant-avatar').attributes('data-lk-avatar')).toBe('pending');
		expect(wrapper.find('.lk-participant-placeholder-icon').exists()).toBe(false);

		// The room assigns both when it connects.
		local.identity = 'ada';
		local.name = 'Ada Lovelace';
		local.emit(ParticipantEvent.ParticipantNameChanged, 'Ada Lovelace');
		await nextTick();

		expect(wrapper.get('.lk-participant-avatar').attributes('data-lk-avatar')).toBe('initials');
		expect(wrapper.get('.lk-participant-avatar-initials').text()).toBe('AL');
	});

	it('shows the avatar in the placeholder of a tile without video', () => {
		const wrapper = mount(RoomContextProvider, {
			props: { room: new Room() },
			slots: {
				default: () =>
					h(ParticipantTile, {
						trackRef: {
							participant: participant('ada', { name: 'Ada Lovelace' }),
							source: Track.Source.Camera,
						},
					}),
			},
		});

		expect(wrapper.get('.lk-participant-placeholder .lk-participant-avatar').text()).toBe('AL');
	});
});
