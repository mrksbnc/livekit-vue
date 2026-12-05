import { mount, type VueWrapper } from '@vue/test-utils';
import { Participant, ParticipantEvent, Room, Track } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, type PropType } from 'vue';

import {
	ParticipantAvatar,
	ParticipantContextProvider,
	ParticipantTile,
	RoomContextProvider,
} from '#/components/index.ts';
import { useProvideAvatarContext, type AvatarUrlFilter } from '#/context/avatar.context.ts';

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

/** A participant who can change their own attributes and metadata, as the raised hand needs. */
function withOwnData(p: Participant, canUpdateMetadata = true): Participant {
	Object.assign(p, {
		permissions: {
			canPublish: true,
			canPublishData: true,
			canPublishSources: [],
			canSubscribe: true,
			canUpdateMetadata,
			hidden: false,
		},
	});
	p.emit(ParticipantEvent.ParticipantPermissionsChanged);

	return p;
}

describe('ParticipantAvatar with data that the participant can change', () => {
	const TRACKER = 'https://tracker.example/pixel.png';

	it('does not load a URL that the participant could have set', () => {
		const fromAttributes = avatarOf(
			withOwnData(participant('eve', { name: 'Eve', attributes: { avatar: TRACKER } })),
		);
		const fromMetadata = avatarOf(
			withOwnData(
				participant('eve', { name: 'Eve', metadata: JSON.stringify({ avatar: TRACKER }) }),
			),
		);
		const onThisHost = avatarOf(
			withOwnData(participant('eve', { name: 'Eve', attributes: { avatar: '/api/logout' } })),
		);

		for (const wrapper of [fromAttributes, fromMetadata, onThisHost]) {
			expect(wrapper.find('img').exists()).toBe(false);
			expect(wrapper.get('.lk-participant-avatar').text()).toBe('E');
		}
	});

	it('loads a picture that needs no request', () => {
		const picture = 'data:image/png;base64,AAAA';
		const wrapper = avatarOf(
			withOwnData(participant('ada', { name: 'Ada', attributes: { avatar: picture } })),
		);

		expect(wrapper.get('img').attributes('src')).toBe(picture);
	});

	it('follows a change of the permission', async () => {
		const ada = participant('ada', { name: 'Ada', attributes: { avatar: TRACKER } });
		const wrapper = avatarOf(ada);

		expect(wrapper.get('img').attributes('src')).toBe(TRACKER);

		withOwnData(ada);
		await nextTick();
		expect(wrapper.find('img').exists()).toBe(false);

		withOwnData(ada, false);
		await nextTick();
		expect(wrapper.get('img').attributes('src')).toBe(TRACKER);
	});

	it('loads the URLs that the check of the component allows', () => {
		const ada = withOwnData(
			participant('ada', {
				name: 'Ada',
				attributes: { avatar: TRACKER },
				metadata: JSON.stringify({ avatar: 'https://cdn.example/ada.png' }),
			}),
		);
		const allowUrl = vi.fn((url: string) => url.startsWith('https://cdn.example/'));
		const wrapper = avatarOf(ada, { allowUrl });

		// The picture of the metadata shows, as the check refuses that of the attributes.
		expect(wrapper.get('img').attributes('src')).toBe('https://cdn.example/ada.png');
		expect(allowUrl).toHaveBeenCalledWith(TRACKER, ada);
	});

	it('asks the check for a participant who can not change their data, too', () => {
		const wrapper = avatarOf(
			participant('ada', { name: 'Ada', attributes: { avatar: 'https://cdn.example/ada.png' } }),
			{ allowUrl: () => false },
		);

		expect(wrapper.find('img').exists()).toBe(false);
	});

	it('uses the check of the context, and the check of the component over it', () => {
		const ada = withOwnData(
			participant('ada', { name: 'Ada', attributes: { avatar: 'https://cdn.example/ada.png' } }),
		);
		const Host = defineComponent({
			props: { allowUrl: { type: Function as PropType<AvatarUrlFilter>, default: undefined } },
			setup(props) {
				useProvideAvatarContext({ allowUrl: () => true });

				return () =>
					h(
						ParticipantContextProvider,
						{ participant: ada },
						{ default: () => h(ParticipantAvatar, { allowUrl: props.allowUrl }) },
					);
			},
		});

		expect(mount(Host).get('img').attributes('src')).toBe('https://cdn.example/ada.png');
		expect(
			mount(Host, { props: { allowUrl: () => false } })
				.find('img')
				.exists(),
		).toBe(false);
	});

	it('loads the picture of the src prop without a check', () => {
		const wrapper = avatarOf(withOwnData(participant('ada', { name: 'Ada' })), {
			src: 'https://example.com/prop.png',
			allowUrl: () => false,
		});

		expect(wrapper.get('img').attributes('src')).toBe('https://example.com/prop.png');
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
